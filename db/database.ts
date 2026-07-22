import dotenv from "dotenv";
dotenv.config();

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { INITIAL_CMS_DATA } from "../src/types.js";
import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  initializeFirestore, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  deleteDoc,
  setLogLevel,
  onSnapshot
} from "firebase/firestore";

const DB_DIR = process.env.DATA_DIR || path.join(process.cwd(), "db");

// Helper to ensure the db directory exists
function ensureDbDir() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

// Low-level caching store to eliminate expensive synchronous disk read/write loops
const fileCache = new Map<string, any>();

export function clearDbCache() {
  fileCache.clear();
}

// Low-level read helper
function readJsonFile<T>(filename: string, defaultValue: T): T {
  if (fileCache.has(filename)) {
    return fileCache.get(filename) as T;
  }

  ensureDbDir();
  const filePath = path.join(DB_DIR, filename);

  // BACKWARD COMPATIBILITY MIGRATION: copy from legacy "data/db" persistent location to "/db" if it exists there
  const legacyDataDbPath = path.join(process.cwd(), "data", "db", filename);
  if (fs.existsSync(legacyDataDbPath) && legacyDataDbPath !== filePath) {
    try {
      const content = fs.readFileSync(legacyDataDbPath, "utf-8");
      fs.writeFileSync(filePath, content, "utf-8");
      console.log(`[JSON DATABASE MIGRATION] Migrated ${filename} from legacy data/db to root db directory.`);
      try {
        fs.unlinkSync(legacyDataDbPath);
      } catch (e) {}
    } catch (err) {
      console.error(`Migration from data/db failed for ${filename}:`, err);
    }
  }

  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8").trim();
      if (content) {
        const parsed = JSON.parse(content) as T;
        fileCache.set(filename, parsed);
        return parsed;
      }
    }
  } catch (error) {
    console.error(`Error reading database file ${filename}:`, error);
  }
  // Return the default value and write it if the file doesn't exist yet
  writeJsonFile(filename, defaultValue);
  fileCache.set(filename, defaultValue);
  return defaultValue;
}

// Low-level write helper
function writeJsonFile<T>(filename: string, data: T): void {
  // Update the in-memory cache immediately to avoid stale reads
  fileCache.set(filename, data);

  ensureDbDir();
  const filePath = path.join(DB_DIR, filename);
  try {
    const newContent = JSON.stringify(data, null, 2);
    if (fs.existsSync(filePath)) {
      const currentContent = fs.readFileSync(filePath, "utf-8");
      if (currentContent === newContent) {
        // Content is identical. Skip write to prevent infinite dev server watcher restart loops!
        return;
      }
    }
    fs.writeFileSync(filePath, newContent, "utf-8");

    // Trigger non-blocking Firestore sync if not already inside a sync loop
    if (isFirebaseConnected && dbFirebase && !isSyncingInternal) {
      const collectionsToSync = [
        "applications.json", "contact_messages.json", "demands.json",
        "notices.json", "team.json", "partners.json", "gallery.json",
        "subscribers.json", "branches.json", "cms_data.json", "admin_config.json"
      ];
      if (collectionsToSync.includes(filename)) {
        syncFirebaseWithLocal({ targetFile: filename }).catch(err => {
          console.warn(`[SYNC ENGINE] Background sync triggered by write of ${filename} failed:`, err.message);
        });
      }
    }
  } catch (error) {
    console.error(`Error writing database file ${filename}:`, error);
  }
}

// Types for the DB records (mirrored from src/types.ts)
export interface ApplicationRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  permanentAddress: string;
  temporaryAddress: string;
  passportNo: string;
  dateOfBirth: string;
  academicQualification: string;
  experience: string;
  selectedJobTitle: string;
  photoUrl: string;
  passportUrl: string;
  cvUrl: string;
  submittedAt: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  submittedAt: string;
  replyText?: string;
  repliedAt?: string;
}

export interface DemandRecord {
  id: string;
  title: string;
  companyName: string;
  location: string;
  positionsMale: number;
  positionsFemale: number;
  salary: string;
  foodAllowance: string;
  duration: string;
  workingHours: string;
  workingDays: number;
  recruitmentQuotaCode?: string;
  active: boolean;
  requiredDocuments?: string[];
  demandLetterUrl?: string;
  termsAndConditions?: string;
  subJobs?: any[];
  ageMin?: number;
  ageMax?: number;
}

export interface NoticeRecord {
  id: string;
  title: string;
  description: string;
  tag: string;
  color: string;
  date: string;
  imageUrl?: string;
}

export interface TeamRecord {
  id: string;
  name: string;
  role: string;
  shortDescription: string;
  photoUrl?: string;
}

export interface PartnerRecord {
  id: string;
  name: string;
  logoUrl?: string;
  industry: string;
  website?: string;
  description?: string;
}

export interface GalleryRecord {
  id: string;
  imageUrl: string;
  title: string;
  description: string;
  order?: number;
}

export interface SubscriberRecord {
  id: string;
  email: string;
  status: "active" | "banned";
  subscribedAt: string;
}

export interface BranchRecord {
  id: string;
  name: string;
  address: string;
  email: string;
  contactNo: string;
  contactPersonName: string;
  contactPersonPhone: string;
  contactPersonPhotoUrl?: string;
  createdAt?: string;
}

// Initial default data for seeding
const defaultDemands: DemandRecord[] = [];

const defaultNotices: NoticeRecord[] = [];

const defaultTeam: TeamRecord[] = [];

const defaultPartners: PartnerRecord[] = [];

const defaultGallery: GalleryRecord[] = [];

const defaultBranches: BranchRecord[] = [];

// --- ENCRYPTION AND DECRYPTION ENGINE ---
const ENCRYPTION_ALGORITHM = "aes-256-cbc";
const ENCRYPTION_SALT = process.env.DB_ENCRYPTION_SECRET || process.env.FIREBASE_PROJECT_ID || "als-sec-2026-key-pepper-salt-32b";

function getEncryptionKeyAndIv() {
  const key = crypto.createHash("sha256").update(ENCRYPTION_SALT).digest();
  const iv = crypto.createHash("md5").update(ENCRYPTION_SALT).digest();
  return { key, iv };
}

export function encryptText(text: string): string {
  if (!text) return "";
  if (text.startsWith("__enc__:")) {
    return text;
  }
  try {
    const { key, iv } = getEncryptionKeyAndIv();
    const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");
    return "__enc__:" + encrypted;
  } catch (err) {
    console.error("[SECURITY] Encryption failed:", err);
    return text;
  }
}

export function decryptText(encryptedText: string): string {
  if (!encryptedText) return "";
  if (!encryptedText.startsWith("__enc__:")) {
    return encryptedText;
  }
  try {
    const hex = encryptedText.substring("__enc__:".length);
    const { key, iv } = getEncryptionKeyAndIv();
    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
    let decrypted = decipher.update(hex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (err) {
    return encryptedText;
  }
}

// --- PASSWORD ONE-WAY HASHING ENGINE (PBKDF2 SHA-512) ---
export function hashPassword(password: string): string {
  if (!password) return "";
  if (password.startsWith("__pbkdf2__:") || password.startsWith("__sha256__:")) {
    return password; // Already hashed
  }
  try {
    const salt = crypto.randomBytes(16).toString("hex");
    // Generate PBKDF2 hash using 10000 iterations, 64 bytes key length, sha512 digest
    const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, "sha512").toString("hex");
    return `__pbkdf2__:${salt}:${hash}`;
  } catch (err) {
    console.error("[SECURITY] Password hashing failed, falling back to HMAC-SHA256:", err);
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.createHmac("sha256", salt).update(password).digest("hex");
    return `__sha256__:${salt}:${hash}`;
  }
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  // Support legacy plain-text comparisons (during migrations or defaults)
  if (!storedHash.startsWith("__pbkdf2__:") && !storedHash.startsWith("__sha256__:")) {
    return password === storedHash;
  }
  try {
    if (storedHash.startsWith("__pbkdf2__:")) {
      const parts = storedHash.split(":");
      const salt = parts[1];
      const originalHash = parts[2];
      const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, "sha512").toString("hex");
      return hash === originalHash;
    } else if (storedHash.startsWith("__sha256__:")) {
      const parts = storedHash.split(":");
      const salt = parts[1];
      const originalHash = parts[2];
      const hash = crypto.createHmac("sha256", salt).update(password).digest("hex");
      return hash === originalHash;
    }
  } catch (err) {
    console.error("[SECURITY] Password verification failed:", err);
  }
  return false;
}

// --- FIREBASE FIRESTORE INTEGRATION ENGINE ---
export let dbFirebase: any = null;
export let isFirebaseConnected = false;
let isSyncingInternal = false;
export let isWipingActive = false;
let activeListeners: (() => void)[] = [];
const lastCollectionSizes = new Map<string, number>();

export function setWipingActive(active: boolean) {
  isWipingActive = active;
  console.log(`[SYNC ENGINE] Wiping mode changed to: ${active}`);
}

export function getSentEmails(): string[] {
  return readJsonFile<string[]>("sent_emails.json", []);
}

export function saveSentEmails(sentList: string[]): void {
  writeJsonFile("sent_emails.json", sentList);
}

export function getFirebaseConfig() {
  if (!process.env.FIREBASE_PROJECT_ID) return null;
  
  let projectId = (process.env.FIREBASE_PROJECT_ID || "").trim();
  if (projectId.startsWith("sia-")) {
    projectId = "a" + projectId;
  }
  
  let authDomain = (process.env.FIREBASE_AUTH_DOMAIN || "").trim();
  if (authDomain.startsWith("aasia-")) {
    authDomain = authDomain.replace("aasia-", "asia-");
  } else if (!authDomain) {
    authDomain = `${projectId}.firebaseapp.com`;
  }

  let dbId = (process.env.FIREBASE_DATABASE_ID || "").trim();
  if (!dbId || dbId === "(default)") {
    dbId = "(default)";
  }

  return {
    apiKey: (process.env.FIREBASE_API_KEY || "").trim(),
    authDomain: authDomain,
    projectId: projectId,
    storageBucket: (process.env.FIREBASE_STORAGE_BUCKET || "").trim() || `${projectId}.appspot.com`,
    messagingSenderId: (process.env.FIREBASE_MESSAGING_SENDER_ID || "").trim(),
    appId: (process.env.FIREBASE_APP_ID || "").trim(),
    firestoreDatabaseId: dbId
  };
}

export function initializeFirebase() {
  const config = getFirebaseConfig();
  if (!config || !config.projectId) {
    console.log("[FIREBASE ENGINE] No Firebase configuration found in environment variables. Running in local JSON database mode.");
    isFirebaseConnected = false;
    dbFirebase = null;
    return;
  }

  try {
    // Silence internal firebase/firestore connection warnings and logs to prevent ECONNRESET false-positives
    setLogLevel("silent");

    const apps = getApps();
    let app;
    if (apps.length === 0) {
      app = initializeApp(config);
    } else {
      app = getApp();
    }
    
    const dbId = config.firestoreDatabaseId;
    if (dbId && dbId !== "(default)") {
      dbFirebase = initializeFirestore(app, { experimentalForceLongPolling: true }, dbId);
    } else {
      dbFirebase = initializeFirestore(app, { experimentalForceLongPolling: true });
    }
    isFirebaseConnected = true;
    console.log(`[FIREBASE ENGINE] Initialized and connected successfully to Firestore database: ${config.projectId}/${dbId}`);
    
    // Auto startup the real-time Firebase listeners to keep local databases & files synced with the parallel app
    setupFirebaseListeners();
  } catch (err: any) {
    console.error("[FIREBASE ENGINE] Failed to initialize Firebase:", err.message);
    isFirebaseConnected = false;
    dbFirebase = null;
  }
}

export async function authenticateFirebaseServer(): Promise<boolean> {
  return isFirebaseConnected;
}

export async function reauthenticateFirebaseServer() {
  // No-op
}

export function getFirebaseConnectionStatus() {
  return isFirebaseConnected;
}

export const memoryDb = {
  applications: null as ApplicationRecord[] | null,
  contact_messages: null as ContactMessageRecord[] | null,
  demands: null as DemandRecord[] | null,
  notices: null as NoticeRecord[] | null,
  team: null as TeamRecord[] | null,
  partners: null as PartnerRecord[] | null,
  gallery: null as GalleryRecord[] | null,
  subscribers: null as SubscriberRecord[] | null,
  branches: null as BranchRecord[] | null,
  cms_data: null as any
};

export async function performLocalWipe() {
  if (isWipingActive) return;
  console.log("\n[SYNC ENGINE] ==========================================");
  console.log("[SYNC ENGINE] CRITICAL: REMOTE EMERGENCY SYSTEM WIPE DETECTED");
  console.log("[SYNC ENGINE] Synchronizing local files and databases to clean wiped state...");
  console.log("[SYNC ENGINE] ==========================================\n");

  setWipingActive(true);
  try {
    const cleanFolder = (dir: string) => {
      if (fs.existsSync(dir)) {
        fs.readdirSync(dir).forEach(file => {
          const p = path.join(dir, file);
          if (fs.lstatSync(p).isDirectory()) {
            cleanFolder(p);
            try { fs.rmdirSync(p); } catch (e) {}
          } else {
            try { fs.unlinkSync(p); } catch (e) {}
          }
        });
      }
    };

    // 1. Wipe out local db files (all .json files except admin_config.json)
    const rootDbDir = DB_DIR;
    if (fs.existsSync(rootDbDir)) {
      fs.readdirSync(rootDbDir).forEach(file => {
        if (file === "admin_config.json") {
          return; // Preserve customized administrator credentials and SMTP configuration
        }
        if (file.endsWith(".json")) {
          try { fs.unlinkSync(path.join(rootDbDir, file)); } catch (e) {}
        }
      });
    }

    // 2. Wipe out Company Profile PDF, hero background, and favicon files from public and dist
    const publicDir = path.join(process.cwd(), "public");
    const targetResetDirs = [publicDir, path.join(process.cwd(), "dist")];
    targetResetDirs.forEach(dir => {
      if (fs.existsSync(dir)) {
        try {
          fs.readdirSync(dir).forEach(file => {
            if (file === "Asia Link Services Company Profile.pdf" || file.startsWith("hero_background.") || file.startsWith("favicon.") || file.startsWith("company_logo")) {
              try {
                fs.unlinkSync(path.join(dir, file));
              } catch (err) {}
            }
          });
        } catch (e) {}
      }
    });

    // 3. Clear dynamic uploads directories inside src/images
    const uploadsDir = path.join(process.cwd(), "src", "images");
    const uploadSubdirs = ["demands", "notices", "gallery", "ourteam", "branches", "partners"];
    uploadSubdirs.forEach(subdir => {
      const fullPath = path.join(uploadsDir, subdir);
      if (fs.existsSync(fullPath)) {
        fs.readdirSync(fullPath).forEach(file => {
          const p = path.join(fullPath, file);
          try {
            if (fs.lstatSync(p).isDirectory()) {
              cleanFolder(p);
              try { fs.rmdirSync(p); } catch (e) {}
            } else {
              try { fs.unlinkSync(p); } catch (e) {}
            }
          } catch (e) {}
        });
      }
    });

    // 4. Reinitialize database locally to create clean empty JSON files
    clearDbCache();
    await initializeDatabase({ keepDatabaseEmpty: true });

    console.log("[SYNC ENGINE] Remote Emergency System Wipe completed locally successfully!");
  } catch (err: any) {
    console.log("[SYNC ENGINE] Error during remote wipe execution:", err.message);
  } finally {
    setWipingActive(false);
  }
}

export function setupFirebaseListeners() {
  if (!isFirebaseConnected || !dbFirebase) return;

  // Clean up any existing listeners first
  activeListeners.forEach(unsubscribe => {
    try { unsubscribe(); } catch (e) {}
  });
  activeListeners = [];
  lastCollectionSizes.clear();

  console.log("[SYNC ENGINE] Setting up real-time Firebase listeners for parallel app sync...");

  // 1. Listen to structured collections
  collectionMappings.forEach(({ file, collection: colName }) => {
    try {
      const colRef = collection(dbFirebase, colName);
      const unsubscribe = onSnapshot(colRef, (snapshot) => {
        // Skip updates if wiping is active or if we are actively performing an internal sync
        if (isSyncingInternal || isWipingActive) return;

        // Keep track of the size of this collection
        lastCollectionSizes.set(colName, snapshot.size);

        // Check if a remote Emergency System Wipe occurred (all core collections are empty, but locally we still have data)
        const coreCols = ["demands", "notices", "team", "partners", "gallery"];
        const allCoreEmpty = coreCols.every(c => lastCollectionSizes.has(c) && lastCollectionSizes.get(c) === 0);
        
        if (allCoreEmpty) {
          const hasLocalData = coreCols.some(c => {
            try {
              const localData = readJsonFile<any[]>(`${c}.json`, []);
              return localData.length > 0;
            } catch (e) {
              return false;
            }
          });
          
          if (hasLocalData) {
            console.log("[SYNC ENGINE] Remote wipe detected via core collections being empty. Initiating local wipe...");
            performLocalWipe().catch(err => {
              console.log("[SYNC ENGINE] Remote wipe execution failed:", err.message);
            });
            return;
          }
        }

        const remoteDocs = snapshot.docs;
        const remoteData = remoteDocs.map(docSnap => docSnap.data());

        // Sort remote data descending by timestamp to match local cache ordering
        remoteData.sort((a, b) => {
          const tA = getTimestamp(a);
          const tB = getTimestamp(b);
          return tB - tA;
        });

        // Compare with local copy
        const localData = readJsonFile<any[]>(file, []);
        if (JSON.stringify(localData) !== JSON.stringify(remoteData)) {
          console.log(`[SYNC ENGINE] [REALTIME] Firestore change detected on '${colName}'. Syncing local file '${file}'...`);
          isSyncingInternal = true;
          try {
            writeJsonFile(file, remoteData);
          } catch (writeErr: any) {
            console.log(`[SYNC ENGINE] [REALTIME] Error writing local file for '${colName}':`, writeErr.message);
          } finally {
            isSyncingInternal = false;
          }
        }
      }, (err) => {
        console.log(`[SYNC ENGINE] [REALTIME] Listener error on '${colName}':`, err.message);
      });
      activeListeners.push(unsubscribe);
    } catch (err: any) {
      console.log(`[SYNC ENGINE] [REALTIME] Failed to subscribe to '${colName}':`, err.message);
    }
  });

  // 2. Listen to CMS Data document
  try {
    const cmsDocRef = doc(dbFirebase, "cms_data", "main");
    const unsubscribeCms = onSnapshot(cmsDocRef, (docSnap) => {
      if (isSyncingInternal || isWipingActive) return;

      if (docSnap.exists()) {
        const remoteCms = docSnap.data();
        const localCms = readJsonFile<any>("cms_data.json", INITIAL_CMS_DATA);

        if (JSON.stringify(localCms) !== JSON.stringify(remoteCms)) {
          console.log("[SYNC ENGINE] [REALTIME] CMS Data change detected in Firestore. Syncing locally...");
          isSyncingInternal = true;
          try {
            writeJsonFile("cms_data.json", remoteCms);
          } catch (err: any) {
            console.log("[SYNC ENGINE] [REALTIME] Error writing local CMS file:", err.message);
          } finally {
            isSyncingInternal = false;
          }
        }
      }
    }, (err) => {
      console.log("[SYNC ENGINE] [REALTIME] Listener error on cms_data:", err.message);
    });
    activeListeners.push(unsubscribeCms);
  } catch (err: any) {
    console.log("[SYNC ENGINE] [REALTIME] Failed to subscribe to cms_data:", err.message);
  }

  // 3. Listen to Admin Config document
  try {
    const adminDocRef = doc(dbFirebase, "admin_config", "main");
    const unsubscribeAdmin = onSnapshot(adminDocRef, (docSnap) => {
      if (isSyncingInternal || isWipingActive) return;

      if (docSnap.exists()) {
        const remoteAdmin = docSnap.data();
        const localAdmin = readJsonFile<any>("admin_config.json", null);

        if (JSON.stringify(localAdmin) !== JSON.stringify(remoteAdmin)) {
          console.log("[SYNC ENGINE] [REALTIME] Admin Config change detected in Firestore. Syncing locally...");
          isSyncingInternal = true;
          try {
            writeJsonFile("admin_config.json", remoteAdmin);
            clearDbCache();
          } catch (err: any) {
            console.log("[SYNC ENGINE] [REALTIME] Error writing local Admin Config file:", err.message);
          } finally {
            isSyncingInternal = false;
          }
        }
      }
    }, (err) => {
      console.log("[SYNC ENGINE] [REALTIME] Listener error on admin_config:", err.message);
    });
    activeListeners.push(unsubscribeAdmin);
  } catch (err: any) {
    console.log("[SYNC ENGINE] [REALTIME] Failed to subscribe to admin_config:", err.message);
  }

  // 4. Listen to Uploaded Files (for adding/deleting uploaded files)
  try {
    const filesCol = collection(dbFirebase, "uploaded_files");
    const unsubscribeFiles = onSnapshot(filesCol, async (snapshot) => {
      if (isSyncingInternal || isWipingActive) return;

      // Check document changes (additions, modifications, removals)
      snapshot.docChanges().forEach(async (change) => {
        const data = change.doc.data();
        const urlPath = data.path;
        if (!urlPath) return;

        if (change.type === "added" || change.type === "modified") {
          const { targetPath } = getLocalFilePath(urlPath);
          let shouldDownload = false;

          if (!fs.existsSync(targetPath)) {
            shouldDownload = true;
          } else if (change.type === "modified") {
            shouldDownload = true;
          } else if (change.type === "added") {
            const localSize = fs.existsSync(targetPath) ? fs.statSync(targetPath).size : -1;
            if (data.fileSize !== undefined) {
              if (localSize !== data.fileSize) {
                console.log(`[SYNC ENGINE] [REALTIME] File ${urlPath} size differs (local: ${localSize} bytes, remote: ${data.fileSize} bytes). Downloading...`);
                shouldDownload = true;
              }
            } else {
              // Fallback for custom system files which must always sync if present in Firestore
              if (urlPath === "/company_logo.png" || urlPath === "/favicon.png" || urlPath === "/Asia Link Services Company Profile.pdf" || urlPath.includes("hero_background.")) {
                console.log(`[SYNC ENGINE] [REALTIME] Ensuring custom system file is synced: ${urlPath}. Downloading...`);
                shouldDownload = true;
              } else if (data.syncedAt) {
                try {
                  const localMtime = fs.statSync(targetPath).mtime.getTime();
                  const remoteTime = new Date(data.syncedAt).getTime();
                  // If remote is newer by more than 2 seconds, download it
                  if (remoteTime > localMtime + 2000) {
                    shouldDownload = true;
                  }
                } catch (statErr) {
                  shouldDownload = true;
                }
              }
            }
          }

          if (shouldDownload) {
            console.log(`[SYNC ENGINE] [REALTIME] Syncing/Downloading file: ${urlPath}. Fetching chunks from Firestore...`);
            try {
              let base64Data = "";
              if (data.isChunked && data.totalChunks) {
                const docId = change.doc.id;
                const chunks: string[] = [];
                let missingChunk = false;

                for (let i = 0; i < data.totalChunks; i++) {
                  const chunkRef = doc(dbFirebase, "uploaded_file_chunks", `${docId}_chunk_${i}`);
                  const chunkSnap = await getDoc(chunkRef);
                  if (chunkSnap.exists()) {
                    chunks.push(chunkSnap.data().data || "");
                  } else {
                    missingChunk = true;
                    break;
                  }
                }
                if (!missingChunk) {
                  base64Data = chunks.join("");
                }
              } else {
                base64Data = data.base64Data || "";
              }

              if (base64Data) {
                const { targetPath, distTargetPath } = getLocalFilePath(urlPath);
                fs.mkdirSync(path.dirname(targetPath), { recursive: true });
                let buffer: Buffer;
                if (base64Data.includes(";base64,")) {
                  const parts = base64Data.split(";base64,");
                  buffer = Buffer.from(parts[1], "base64");
                } else {
                  buffer = Buffer.from(base64Data, "base64");
                }
                fs.writeFileSync(targetPath, buffer);
                if (distTargetPath) {
                  fs.mkdirSync(path.dirname(distTargetPath), { recursive: true });
                  fs.writeFileSync(distTargetPath, buffer);
                }


                console.log(`[SYNC ENGINE] [REALTIME] Restored file: ${urlPath}`);
              }
            } catch (err: any) {
              console.log(`[SYNC ENGINE] [REALTIME] Failed to restore file ${urlPath}:`, err.message);
            }
          }
        } else if (change.type === "removed") {
          console.log(`[SYNC ENGINE] [REALTIME] File deletion detected: ${urlPath}. Removing locally...`);
          const { targetPath, distTargetPath } = getLocalFilePath(urlPath);
          try {
            if (fs.existsSync(targetPath)) {
              fs.unlinkSync(targetPath);
            }
            if (distTargetPath && fs.existsSync(distTargetPath)) {
              fs.unlinkSync(distTargetPath);
            }
            console.log(`[SYNC ENGINE] [REALTIME] Deleted local file: ${urlPath}`);
          } catch (err: any) {
            console.log(`[SYNC ENGINE] [REALTIME] Failed to delete file locally: ${urlPath}:`, err.message);
          }
        }
      });
    }, (err) => {
      console.log("[SYNC ENGINE] [REALTIME] Listener error on uploaded_files:", err.message);
    });
    activeListeners.push(unsubscribeFiles);
  } catch (err: any) {
    console.log("[SYNC ENGINE] [REALTIME] Failed to subscribe to uploaded_files:", err.message);
  }
}

// Table mappings for JSON database files and their respective collections
const collectionMappings = [
  { file: "applications.json", collection: "applications" },
  { file: "contact_messages.json", collection: "contact_messages" },
  { file: "demands.json", collection: "demands" },
  { file: "notices.json", collection: "notices" },
  { file: "team.json", collection: "team" },
  { file: "partners.json", collection: "partners" },
  { file: "gallery.json", collection: "gallery" },
  { file: "subscribers.json", collection: "subscribers" },
  { file: "branches.json", collection: "branches" }
];

function getTimestamp(record: any): number {
  const keys = ["updatedAt", "submittedAt", "createdAt", "repliedAt", "subscribedAt", "date"];
  for (const k of keys) {
    if (record[k]) {
      try {
        const t = new Date(record[k]).getTime();
        if (!isNaN(t)) return t;
      } catch (e) {}
    }
  }
  return 0;
}

export async function syncFirebaseWithLocal(options?: { forceClearFirestore?: boolean; forceUploadLocal?: boolean; targetFile?: string }) {
  if (isWipingActive && !options?.forceClearFirestore && !options?.forceUploadLocal) {
    console.log("[SYNC ENGINE] Wipe operation is active. Skipping synchronization to prevent race conditions.");
    return;
  }

  if (!isFirebaseConnected || !dbFirebase) {
    console.log("[SYNC ENGINE] Firebase is not connected. Skipping Firestore synchronization.");
    return;
  }

  if (isSyncingInternal) {
    console.log("[SYNC ENGINE] Sync is already in progress. Skipping duplicate execution.");
    return;
  }

  isSyncingInternal = true;
  const targetFile = options?.targetFile;
  if (targetFile) {
    console.log(`[SYNC ENGINE] Starting selective synchronization for: ${targetFile}`);
  } else {
    console.log(`[SYNC ENGINE] Starting full database synchronization... Options:`, options || "None");
  }

  try {
    // 1. Sync structured collections
    for (const mapping of collectionMappings) {
      const { file, collection: colName } = mapping;

      // If a specific targetFile is specified, skip other files
      if (targetFile && targetFile !== file) {
        continue;
      }

      const localData = readJsonFile<any[]>(file, []);

      if (options?.forceClearFirestore) {
        try {
          console.log(`[SYNC ENGINE] [${colName}] Force clearing Firestore documents...`);
          const snapshot = await getDocs(collection(dbFirebase, colName));
          for (const docSnap of snapshot.docs) {
            await deleteDoc(docSnap.ref);
          }
          console.log(`[SYNC ENGINE] [${colName}] Firestore collection cleared.`);
        } catch (colClearErr: any) {
          console.error(`[SYNC ENGINE] [${colName}] Failed to clear collection during force clear:`, colClearErr.message);
        }
        continue;
      }

      if (options?.forceUploadLocal) {
        console.log(`[SYNC ENGINE] [${colName}] Force uploading local records to Firestore (${localData.length} items)...`);
        for (const item of localData) {
          if (!item.id) continue;
          await setDoc(doc(dbFirebase, colName, item.id), item);
        }
        console.log(`[SYNC ENGINE] [${colName}] Force upload completed.`);
        continue;
      }

      if (targetFile) {
        // Since we are running a selective sync due to a local write, localData is the authoritative state!
        // We want to upload any local items (and update if they exist/changed) and delete any Firestore document
        // that is not in localData.
        console.log(`[SYNC ENGINE] [${colName}] Authoritative local write detected. Updating Firestore to match local state...`);
        const snapshot = await getDocs(collection(dbFirebase, colName));
        const remoteDocs = snapshot.docs;
        const localIds = new Set(localData.map(item => item.id).filter(Boolean));

        // 1. Upload/update all local items
        for (const item of localData) {
          if (!item.id) continue;
          await setDoc(doc(dbFirebase, colName, item.id), item);
        }

        // 2. Delete any document in Firestore that is no longer present locally
        for (const docSnap of remoteDocs) {
          if (!localIds.has(docSnap.id)) {
            console.log(`[SYNC ENGINE] [${colName}] Document ${docSnap.id} was deleted locally. Deleting from Firestore...`);
            await deleteDoc(docSnap.ref);
          }
        }
        continue;
      }

      // Bidirectional Synchronization
      console.log(`[SYNC ENGINE] [${colName}] Performing bi-directional synchronization...`);
      const snapshot = await getDocs(collection(dbFirebase, colName));
      const remoteData = snapshot.docs.map(docSnap => docSnap.data());

      const localMap = new Map<string, any>(localData.map(item => [item.id, item]));
      const remoteMap = new Map<string, any>(remoteData.map(item => [item.id, item]));

      const mergedMap = new Map<string, any>();

      // Union of IDs
      const allIds = new Set<string>([...localMap.keys(), ...remoteMap.keys()]);

      for (const id of allIds) {
        const localRec = localMap.get(id);
        const remoteRec = remoteMap.get(id);

        if (localRec && !remoteRec) {
          // Exists locally only -> Upload to remote
          mergedMap.set(id, localRec);
          await setDoc(doc(dbFirebase, colName, id), localRec);
        } else if (!localRec && remoteRec) {
          // Exists remotely only -> Download to local
          mergedMap.set(id, remoteRec);
        } else if (localRec && remoteRec) {
          // Exists in both -> resolve via timestamp
          const localTime = getTimestamp(localRec);
          const remoteTime = getTimestamp(remoteRec);

          if (localTime >= remoteTime) {
            mergedMap.set(id, localRec);
            // Sync to Firestore if the records differ
            if (JSON.stringify(localRec) !== JSON.stringify(remoteRec)) {
              await setDoc(doc(dbFirebase, colName, id), localRec);
            }
          } else {
            mergedMap.set(id, remoteRec);
          }
        }
      }

      const mergedList = Array.from(mergedMap.values());
      mergedList.sort((a, b) => {
        const tA = getTimestamp(a);
        const tB = getTimestamp(b);
        return tB - tA; // descending order
      });

      writeJsonFile(file, mergedList);
      console.log(`[SYNC ENGINE] [${colName}] Synced. Total records: ${mergedList.length}`);
    }

    // 2. Sync CMS Data (Single Document)
    if (!targetFile || targetFile === "cms_data.json") {
      const localCms = readJsonFile<any>("cms_data.json", INITIAL_CMS_DATA);
      const cmsDocRef = doc(dbFirebase, "cms_data", "main");

      if (options?.forceClearFirestore) {
        console.log(`[SYNC ENGINE] [cms_data] Force deleting Firestore CMS document...`);
        await deleteDoc(cmsDocRef);
      } else if (options?.forceUploadLocal || targetFile === "cms_data.json") {
        console.log(`[SYNC ENGINE] [cms_data] Uploading authoritative local CMS data to Firestore...`);
        await setDoc(cmsDocRef, localCms);
      } else {
        console.log(`[SYNC ENGINE] [cms_data] Syncing CMS Data...`);
        const cmsSnap = await getDoc(cmsDocRef);
        if (!cmsSnap.exists()) {
          await setDoc(cmsDocRef, localCms);
        } else {
          const remoteCms = cmsSnap.data();
          const localTime = localCms.updatedAt ? new Date(localCms.updatedAt).getTime() : 0;
          const remoteTime = remoteCms.updatedAt ? new Date(remoteCms.updatedAt).getTime() : 0;

          if (localTime >= remoteTime) {
            writeJsonFile("cms_data.json", localCms);
            if (JSON.stringify(localCms) !== JSON.stringify(remoteCms)) {
              await setDoc(cmsDocRef, localCms);
            }
          } else {
            writeJsonFile("cms_data.json", remoteCms);
          }
        }
      }
      console.log(`[SYNC ENGINE] [cms_data] CMS Data synced successfully.`);
    }

    // 2b. Sync Admin Config (Single Document)
    if (!targetFile || targetFile === "admin_config.json") {
      const localAdmin = readJsonFile<any>("admin_config.json", null);
      const adminDocRef = doc(dbFirebase, "admin_config", "main");

      if (options?.forceClearFirestore) {
        if (localAdmin) {
          console.log(`[SYNC ENGINE] [admin_config] Preserving local Admin Config during Firestore clear...`);
          await setDoc(adminDocRef, localAdmin);
        } else {
          console.log(`[SYNC ENGINE] [admin_config] Force deleting Firestore Admin Config document...`);
          await deleteDoc(adminDocRef);
        }
      } else if (options?.forceUploadLocal || targetFile === "admin_config.json") {
        if (localAdmin) {
          console.log(`[SYNC ENGINE] [admin_config] Uploading authoritative local Admin Config data to Firestore...`);
          await setDoc(adminDocRef, localAdmin);
        }
      } else {
        console.log(`[SYNC ENGINE] [admin_config] Syncing Admin Config...`);
        const adminSnap = await getDoc(adminDocRef);
        if (!adminSnap.exists()) {
          if (localAdmin) {
            await setDoc(adminDocRef, localAdmin);
          }
        } else {
          const remoteAdmin = adminSnap.data();
          if (!localAdmin) {
            writeJsonFile("admin_config.json", remoteAdmin);
            clearDbCache();
          } else {
            const localTime = localAdmin.updatedAt ? new Date(localAdmin.updatedAt).getTime() : 0;
            const remoteTime = remoteAdmin.updatedAt ? new Date(remoteAdmin.updatedAt).getTime() : 0;

            if (localTime >= remoteTime) {
              writeJsonFile("admin_config.json", localAdmin);
              if (JSON.stringify(localAdmin) !== JSON.stringify(remoteAdmin)) {
                await setDoc(adminDocRef, localAdmin);
              }
            } else {
              writeJsonFile("admin_config.json", remoteAdmin);
              clearDbCache();
            }
          }
        }
      }
      console.log(`[SYNC ENGINE] [admin_config] Admin Config synced successfully.`);
    }

    // 3. Sync Uploaded Files
    if (!targetFile) {
      if (options?.forceClearFirestore) {
        try {
          console.log(`[SYNC ENGINE] [uploaded_files] Clearing Firestore file logs...`);
          const filesCol = collection(dbFirebase, "uploaded_files");
          const snapshot = await getDocs(filesCol);
          for (const d of snapshot.docs) {
            await deleteDoc(d.ref);
          }
        } catch (filesClearErr: any) {
          console.error("[SYNC ENGINE] [uploaded_files] Failed to clear file logs collection:", filesClearErr.message);
        }
        try {
          console.log(`[SYNC ENGINE] [uploaded_file_chunks] Clearing Firestore file chunks...`);
          const chunksCol = collection(dbFirebase, "uploaded_file_chunks");
          const chunksSnapshot = await getDocs(chunksCol);
          for (const d of chunksSnapshot.docs) {
            await deleteDoc(d.ref);
          }
        } catch (err: any) {
          console.warn("[SYNC ENGINE] Note: Could not clear uploaded_file_chunks collection:", err.message);
        }
      } else if (options?.forceUploadLocal) {
        await syncUploadedFilesToFirebase(true);
      } else {
        await syncUploadedFilesFromFirebase();
        await syncUploadedFilesToFirebase(false);
      }
    }

    console.log("[SYNC ENGINE] Database synchronization completed successfully!");
  } catch (err: any) {
    console.log("[SYNC ENGINE] Sync postponed. Running locally.");
    isFirebaseConnected = false;
  } finally {
    isSyncingInternal = false;
  }
}

// Helper to seed all database tables with premium default data
export async function initializeDatabase(options?: { forceClearFirestore?: boolean; forceUploadLocal?: boolean; keepDatabaseEmpty?: boolean }): Promise<void> {
  clearDbCache();
  ensureDbDir();
  
  const keepEmpty = !!options?.keepDatabaseEmpty;
  
  // Create /db/applications.json if not exist
  readJsonFile<ApplicationRecord[]>("applications.json", []);
  
  // Create /db/contact_messages.json if not exist
  readJsonFile<ContactMessageRecord[]>("contact_messages.json", []);

  // Create & seed /db/demands.json
  readJsonFile<DemandRecord[]>("demands.json", keepEmpty ? [] : defaultDemands);

  // Create & seed /db/notices.json
  readJsonFile<NoticeRecord[]>("notices.json", keepEmpty ? [] : defaultNotices);

  // Create & seed /db/team.json
  readJsonFile<TeamRecord[]>("team.json", keepEmpty ? [] : defaultTeam);

  // Create & seed /db/partners.json
  readJsonFile<PartnerRecord[]>("partners.json", keepEmpty ? [] : defaultPartners);

  // Create & seed /db/gallery.json
  readJsonFile<GalleryRecord[]>("gallery.json", keepEmpty ? [] : defaultGallery);

  // Create /db/subscribers.json if not exist
  readJsonFile<SubscriberRecord[]>("subscribers.json", []);

  // Create & seed /db/cms_data.json
  const cmsDbPath = path.join(DB_DIR, "cms_data.json");

  // Migrate from "data/db/cms_data.json" if it exists there
  const legacyDataDbCmsPath = path.join(process.cwd(), "data", "db", "cms_data.json");
  if (fs.existsSync(legacyDataDbCmsPath) && !fs.existsSync(cmsDbPath)) {
    try {
      fs.copyFileSync(legacyDataDbCmsPath, cmsDbPath);
      console.log("[JSON DATABASE ENGINE] Migrated cms_data.json from data/db to root db directory.");
      try {
        fs.unlinkSync(legacyDataDbCmsPath);
      } catch (e) {}
    } catch (err) {
      console.error("Failed to migrate cms_data.json from data/db:", err);
    }
  }

  if (!fs.existsSync(cmsDbPath)) {
    const legacyCmsPath = path.join(process.cwd(), "data", "cms_data.json");
    const publicCmsPath = path.join(process.cwd(), "public", "cms_data.json");
    if (fs.existsSync(legacyCmsPath)) {
      try {
        fs.copyFileSync(legacyCmsPath, cmsDbPath);
        console.log("[JSON DATABASE ENGINE] Initialized cms_data.json in db folder from data/cms_data.json.");
      } catch (err) {
        console.error("Failed to copy legacy cms_data.json:", err);
      }
    } else if (fs.existsSync(publicCmsPath)) {
      try {
        fs.copyFileSync(publicCmsPath, cmsDbPath);
        console.log("[JSON DATABASE ENGINE] Initialized cms_data.json in db folder from public/cms_data.json.");
      } catch (err) {
        console.error("Failed to copy public cms_data.json:", err);
      }
    } else {
      writeJsonFile("cms_data.json", INITIAL_CMS_DATA);
      console.log("[JSON DATABASE ENGINE] Seeding cms_data.json with INITIAL_CMS_DATA.");
    }
  } else {
    try {
      const content = fs.readFileSync(cmsDbPath, "utf-8").trim();
      if (!content || content === "{}" || content === "[]") {
        writeJsonFile("cms_data.json", INITIAL_CMS_DATA);
        console.log("[JSON DATABASE ENGINE] Seeded empty/corrupt cms_data.json with INITIAL_CMS_DATA.");
      }
    } catch (err) {
      writeJsonFile("cms_data.json", INITIAL_CMS_DATA);
    }
  }
  
  console.log("[JSON DATABASE ENGINE] All tables verified and seed checked in 'db' folder.");

  // Initialize and sync Firestore if available
  try {
    initializeFirebase();
    if (isFirebaseConnected) {
      if (!options || (!options.forceClearFirestore && !options.forceUploadLocal)) {
        console.log("[JSON DATABASE ENGINE] Firebase detected. Launching initial data synchronization with Firestore...");
        // Run as non-blocking background task to keep server startup instantaneous
        syncFirebaseWithLocal().catch(err => {
          console.log("[JSON DATABASE ENGINE] Background sync with Firestore postponed:", err.message);
        });
      }
    }
  } catch (err: any) {
    console.log("[JSON DATABASE ENGINE] Firebase setup bypassed during initialization:", err.message);
  }
}

// Database actions interface
export const db = {
  // 1. Applications (Job Applications submitted)
  getApplications: (): ApplicationRecord[] => {
    return readJsonFile<ApplicationRecord[]>("applications.json", []);
  },
  saveApplication: (app: Omit<ApplicationRecord, "id" | "submittedAt">): ApplicationRecord => {
    const newApp: ApplicationRecord = {
      ...app,
      id: `app-${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      submittedAt: new Date().toISOString()
    };

    // Always update local disk cache first
    const apps = readJsonFile<ApplicationRecord[]>("applications.json", []);
    apps.unshift(newApp);
    writeJsonFile("applications.json", apps);

    return newApp;
  },
  deleteApplication: (id: string): boolean => {
    // Always update local disk cache first
    const apps = readJsonFile<ApplicationRecord[]>("applications.json", []);
    const filtered = apps.filter(a => a.id !== id);
    const deleted = filtered.length !== apps.length;
    if (deleted) {
      writeJsonFile("applications.json", filtered);
    }
    return deleted;
  },

  // 2. Contact Messages
  getContactMessages: (): ContactMessageRecord[] => {
    const msgs = readJsonFile<ContactMessageRecord[]>("contact_messages.json", []);

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const activeMsgs = msgs.filter(m => {
      try {
        if (!m.replyText) {
          return true; // Keep all active (unresolved) tickets regardless of age
        }
        const compareTimeStr = m.repliedAt || m.submittedAt;
        const compareTime = new Date(compareTimeStr).getTime();
        return compareTime >= thirtyDaysAgo;
      } catch (e) {
        return true; // Keep if invalid date format
      }
    });

    if (activeMsgs.length !== msgs.length) {
      writeJsonFile("contact_messages.json", activeMsgs);
    }
    return activeMsgs;
  },
  saveContactMessage: (msg: Omit<ContactMessageRecord, "id" | "submittedAt">): ContactMessageRecord => {
    const newMsg: ContactMessageRecord = {
      ...msg,
      id: `msg-${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      submittedAt: new Date().toISOString()
    };

    // Always update local disk cache first
    const msgs = readJsonFile<ContactMessageRecord[]>("contact_messages.json", []);
    msgs.unshift(newMsg);
    writeJsonFile("contact_messages.json", msgs);

    return newMsg;
  },
  deleteContactMessage: (id: string): boolean => {
    // Always update local disk cache first
    const msgs = readJsonFile<ContactMessageRecord[]>("contact_messages.json", []);
    const filtered = msgs.filter(m => m.id !== id);
    const deleted = filtered.length !== msgs.length;
    if (deleted) {
      writeJsonFile("contact_messages.json", filtered);
    }
    return deleted;
  },
  updateContactMessage: (id: string, updates: Partial<ContactMessageRecord>): boolean => {
    // Always update local disk cache first
    const msgs = readJsonFile<ContactMessageRecord[]>("contact_messages.json", []);
    const idx = msgs.findIndex(m => m.id === id);
    let updated = false;
    if (idx !== -1) {
      msgs[idx] = { ...msgs[idx], ...updates };
      writeJsonFile("contact_messages.json", msgs);
      updated = true;
    }
    return updated;
  },

  // 3. Demands (Vacancies)
  getDemands: (): DemandRecord[] => {
    return readJsonFile<DemandRecord[]>("demands.json", defaultDemands);
  },
  saveDemands: (demands: DemandRecord[]): void => {
    writeJsonFile("demands.json", demands);
  },

  // 4. Notices
  getNotices: (): NoticeRecord[] => {
    return readJsonFile<NoticeRecord[]>("notices.json", defaultNotices);
  },
  saveNotices: (notices: NoticeRecord[]): void => {
    writeJsonFile("notices.json", notices);
  },

  // 5. Team Details
  getTeam: (): TeamRecord[] => {
    return readJsonFile<TeamRecord[]>("team.json", defaultTeam);
  },
  saveTeam: (team: TeamRecord[]): void => {
    writeJsonFile("team.json", team);
  },

  // 6. Partners
  getPartners: (): PartnerRecord[] => {
    return readJsonFile<PartnerRecord[]>("partners.json", defaultPartners);
  },
  savePartners: (partners: PartnerRecord[]): void => {
    writeJsonFile("partners.json", partners);
  },

  // 7. Gallery
  getGallery: (): GalleryRecord[] => {
    return readJsonFile<GalleryRecord[]>("gallery.json", defaultGallery);
  },
  saveGallery: (gallery: GalleryRecord[]): void => {
    writeJsonFile("gallery.json", gallery);
  },

  // 8. General CMS data
  getCmsData: (): any => {
    const data = readJsonFile<any>("cms_data.json", INITIAL_CMS_DATA);
    const merged = { ...INITIAL_CMS_DATA, ...data };
    if (!merged.mobileApps) {
      merged.mobileApps = {
        android: { type: "none" },
        ios: { type: "none" }
      };
    }
    return merged;
  },
  saveCmsData: (data: any): void => {
    if (data) {
      delete data.aboutNepal;
      delete data.companyMeta;
      delete data.documentsRequired;
      delete data.provinces;
      if (typeof data.logoUrl === "string" && data.logoUrl.startsWith("/company_logo.png")) {
        data.logoUrl = "/company_logo.png";
      }
      if (typeof data.heroBgUrl === "string" && data.heroBgUrl.includes("hero_background.")) {
        data.heroBgUrl = data.heroBgUrl.split("?")[0];
      }
    }
    writeJsonFile("cms_data.json", data);
  },

  // 9. Subscribers
  getSubscribers: (): SubscriberRecord[] => {
    const list = readJsonFile<SubscriberRecord[]>("subscribers.json", []);

    // Auto-repair any subscriber records missing an id or status
    let repaired = false;
    const repairedList = list.map((s: any, idx: number) => {
      const copy = { ...s };
      if (!copy.id) {
        repaired = true;
        copy.id = `sub-${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 5)}`;
      }
      if (!copy.status) {
        repaired = true;
        copy.status = "active";
      }
      return copy;
    });

    if (repaired) {
      writeJsonFile("subscribers.json", repairedList);
    }
    return repairedList;
  },
  saveSubscriber: (email: string): SubscriberRecord | null => {
    const subs = readJsonFile<SubscriberRecord[]>("subscribers.json", []);
    const existing = subs.find(s => s.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      if (existing.status === "banned") {
        return null;
      }
      return existing;
    }

    const newSub: SubscriberRecord = {
      id: `sub-${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      email,
      status: "active",
      subscribedAt: new Date().toISOString()
    };

    subs.unshift(newSub);
    writeJsonFile("subscribers.json", subs);

    return newSub;
  },
  updateSubscriber: (id: string, updates: Partial<SubscriberRecord>): boolean => {
    const subs = readJsonFile<SubscriberRecord[]>("subscribers.json", []);
    const idx = subs.findIndex(s => s.id === id);
    let updated = false;
    if (idx !== -1) {
      subs[idx] = { ...subs[idx], ...updates };
      writeJsonFile("subscribers.json", subs);
      updated = true;
    }
    return updated;
  },
  deleteSubscriber: (id: string): boolean => {
    const subs = readJsonFile<SubscriberRecord[]>("subscribers.json", []);
    const filtered = subs.filter(s => s.id !== id);
    const deleted = filtered.length !== subs.length;
    if (deleted) {
      writeJsonFile("subscribers.json", filtered);
    }
    return deleted;
  },

  // 9b. Branches
  getBranches: (): BranchRecord[] => {
    return readJsonFile<BranchRecord[]>("branches.json", defaultBranches);
  },
  saveBranches: (branches: BranchRecord[]): void => {
    writeJsonFile("branches.json", branches);
  },

  // 10. Administrator Config Store
  getAdminConfig: (): any => {
    const raw = readJsonFile<any>("admin_config.json", null);
    if (!raw) return null;
    const decrypted = { ...raw };
    if (decrypted.adminPassword) {
      if (decrypted.adminPassword.startsWith("__enc__:")) {
        decrypted.adminPassword = decryptText(decrypted.adminPassword);
      }
    }
    if (decrypted.smtpPass) {
      decrypted.smtpPass = decryptText(decrypted.smtpPass);
    }
    return decrypted;
  },
  saveAdminConfig: (config: any): void => {
    if (!config) return;
    const processed = { ...config };
    if (processed.adminPassword) {
      if (!processed.adminPassword.startsWith("__pbkdf2__:") && !processed.adminPassword.startsWith("__sha256__:")) {
        processed.adminPassword = hashPassword(processed.adminPassword);
      }
    }
    if (processed.smtpPass) {
      processed.smtpPass = encryptText(processed.smtpPass);
    }
    processed.updatedAt = new Date().toISOString();
    writeJsonFile("admin_config.json", processed);
  }
};

// --- Firebase File Sync Services ---

function getLocalFilePath(urlPath: string): { targetPath: string, distTargetPath?: string } {
  const decodedPath = decodeURIComponent(urlPath);
  const normalized = decodedPath.startsWith("/") ? decodedPath : "/" + decodedPath;
  
  let targetPath = "";
  let distTargetPath = "";
  const distDirExists = fs.existsSync(path.join(process.cwd(), "dist"));

  if (normalized.startsWith("/src/images/") || normalized.startsWith("/src/assets/") || normalized.startsWith("/src/mobile apps/")) {
    targetPath = path.join(process.cwd(), normalized);
    if (distDirExists) {
      if (normalized.includes("/applications/")) {
        distTargetPath = path.join(process.cwd(), "dist", "src", "assets", "applications", path.basename(normalized));
      } else if (normalized.startsWith("/src/mobile apps/")) {
        distTargetPath = path.join(process.cwd(), "dist", "src", "mobile apps", path.basename(normalized));
      } else {
        const relPath = normalized.replace(/^\/src\/images\//, "").replace(/^\/src\/assets\//, "");
        distTargetPath = path.join(process.cwd(), "dist", "src", "images", relPath);
      }
    }
  } else {
    const fileName = path.basename(normalized);
    targetPath = path.join(process.cwd(), "public", fileName);
    if (distDirExists) {
      distTargetPath = path.join(process.cwd(), "dist", fileName);
    }
  }
  return { targetPath, distTargetPath };
}

export async function saveUploadedFileToFirebase(urlPath: string, base64Data: string) {
  if (!isFirebaseConnected || !dbFirebase) return;
  try {
    const docId = encodeURIComponent(urlPath);
    const chunkSize = 800 * 1024; // 800 KB safely below 1 MB limit

    let byteSize = 0;
    try {
      const cleanBase64 = base64Data.split(";base64,")[1] || base64Data;
      byteSize = Buffer.from(cleanBase64, "base64").length;
    } catch (e) {}

    if (base64Data.length > chunkSize) {
      const totalChunks = Math.ceil(base64Data.length / chunkSize);
      console.log(`[UPLOAD SYNC] File ${urlPath} is large (${base64Data.length} chars). Chunking into ${totalChunks} parts...`);

      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, base64Data.length);
        const chunkStr = base64Data.substring(start, end);

        await setDoc(doc(dbFirebase, "uploaded_file_chunks", `${docId}_chunk_${i}`), {
          chunkIndex: i,
          data: chunkStr
        });
      }

      await setDoc(doc(dbFirebase, "uploaded_files", docId), {
        path: urlPath,
        isChunked: true,
        totalChunks,
        fileSize: byteSize,
        syncedAt: new Date().toISOString()
      });
    } else {
      await setDoc(doc(dbFirebase, "uploaded_files", docId), {
        path: urlPath,
        base64Data,
        fileSize: byteSize,
        syncedAt: new Date().toISOString()
      });
    }
    console.log(`[UPLOAD SYNC] Saved file ${urlPath} to Firestore (size: ${byteSize} bytes).`);
  } catch (err: any) {
    console.error(`[UPLOAD SYNC] Failed to save ${urlPath} to Firestore:`, err.message);
  }
}

export async function deleteUploadedFileFromFirebase(urlPath: string) {
  if (!isFirebaseConnected || !dbFirebase) return;
  try {
    const docId = encodeURIComponent(urlPath);
    const docRef = doc(dbFirebase, "uploaded_files", docId);
    
    // Check for chunked file under a try-catch block so that if getDoc fails or is offline,
    // we still try to delete the main document and chunks.
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        if (data.isChunked && data.totalChunks) {
          const total = data.totalChunks;
          console.log(`[FILE CLEANUP] File ${urlPath} is chunked. Deleting ${total} chunks...`);
          for (let i = 0; i < total; i++) {
            await deleteDoc(doc(dbFirebase, "uploaded_file_chunks", `${docId}_chunk_${i}`));
          }
        }
      }
    } catch (chunkErr: any) {
      console.warn(`[FILE CLEANUP] Warning: Could not verify if file ${urlPath} is chunked (could be offline):`, chunkErr.message);
      // As a fallback, try to delete potential chunks anyway (first 10)
      for (let i = 0; i < 10; i++) {
        try {
          await deleteDoc(doc(dbFirebase, "uploaded_file_chunks", `${docId}_chunk_${i}`));
        } catch (e) {}
      }
    }

    await deleteDoc(docRef);
    console.log(`[FILE CLEANUP] Deleted ${urlPath} from Firestore.`);
  } catch (err: any) {
    console.error(`[FILE CLEANUP] Failed to delete ${urlPath} from Firestore:`, err.message);
  }
}

export async function syncUploadedFilesFromFirebase() {
  if (!isFirebaseConnected || !dbFirebase) return;
  try {
    console.log("[FILE SYNC] Pulling remote files from Firestore...");
    const filesCol = collection(dbFirebase, "uploaded_files");
    const snapshot = await getDocs(filesCol);
    const remotePaths = new Set<string>();

    for (const d of snapshot.docs) {
      const data = d.data();
      const urlPath = data.path;
      if (!urlPath) continue;

      remotePaths.add(urlPath);

      let base64Data = "";
      if (data.isChunked && data.totalChunks) {
        console.log(`[FILE SYNC] File ${urlPath} is chunked. Reassembling ${data.totalChunks} chunks...`);
        const docId = d.id;
        const chunks: string[] = [];
        let missingChunk = false;

        for (let i = 0; i < data.totalChunks; i++) {
          const chunkRef = doc(dbFirebase, "uploaded_file_chunks", `${docId}_chunk_${i}`);
          const chunkSnap = await getDoc(chunkRef);
          if (chunkSnap.exists()) {
            chunks.push(chunkSnap.data().data || "");
          } else {
            console.error(`[FILE SYNC] Missing chunk ${i} for file ${urlPath}!`);
            missingChunk = true;
            break;
          }
        }

        if (missingChunk) {
          continue;
        }
        base64Data = chunks.join("");
      } else {
        base64Data = data.base64Data || "";
      }

      if (!base64Data) continue;

      const { targetPath, distTargetPath } = getLocalFilePath(urlPath);
      let buffer: Buffer;
      if (base64Data.includes(";base64,")) {
        const parts = base64Data.split(";base64,");
        buffer = Buffer.from(parts[1], "base64");
      } else {
        buffer = Buffer.from(base64Data, "base64");
      }

      let shouldDownload = false;
      if (!fs.existsSync(targetPath)) {
        shouldDownload = true;
      } else {
        const localSize = fs.statSync(targetPath).size;
        const localMtime = fs.statSync(targetPath).mtime.getTime();
        const remoteTime = data.syncedAt ? new Date(data.syncedAt).getTime() : 0;

        if (localSize !== buffer.length) {
          console.log(`[FILE SYNC] Local file size (${localSize} bytes) differs from remote file size (${buffer.length} bytes) for: ${urlPath}. Overwriting...`);
          shouldDownload = true;
        } else if (remoteTime > localMtime + 2000) {
          console.log(`[FILE SYNC] Remote file ${urlPath} is newer than local file (remote: ${remoteTime}, local: ${localMtime}). Overwriting...`);
          shouldDownload = true;
        }
      }

      if (shouldDownload) {
        console.log(`[FILE SYNC] Downloading and restoring/updating file: ${urlPath}`);
        fs.mkdirSync(path.dirname(targetPath), { recursive: true });
        fs.writeFileSync(targetPath, buffer);
        if (distTargetPath) {
          fs.mkdirSync(path.dirname(distTargetPath), { recursive: true });
          fs.writeFileSync(distTargetPath, buffer);
        }


      }
    }
  } catch (err: any) {
    console.error("[FILE SYNC] Failed to pull files from Firestore:", err.message);
  }
}

export async function syncUploadedFilesToFirebase(forceUploadAll = false) {
  if (!isFirebaseConnected || !dbFirebase) return;
  try {
    console.log("[FILE SYNC] Uploading local files to Firestore...");
    const imagesDir = path.join(process.cwd(), "src", "images");
    const mobileAppsDir = path.join(process.cwd(), "src", "mobile apps");
    const publicDir = path.join(process.cwd(), "public");

    const localFiles: { urlPath: string; absolutePath: string }[] = [];

    if (fs.existsSync(imagesDir)) {
      const subdirs = fs.readdirSync(imagesDir);
      for (const subdir of subdirs) {
        const fullSubdirPath = path.join(imagesDir, subdir);
        if (fs.statSync(fullSubdirPath).isDirectory()) {
          const files = fs.readdirSync(fullSubdirPath);
          for (const f of files) {
            const absolutePath = path.join(fullSubdirPath, f);
            if (fs.statSync(absolutePath).isFile()) {
              localFiles.push({
                urlPath: `/src/images/${subdir}/${f}`,
                absolutePath
              });
            }
          }
        }
      }
    }

    if (fs.existsSync(mobileAppsDir)) {
      const files = fs.readdirSync(mobileAppsDir);
      for (const f of files) {
        const absolutePath = path.join(mobileAppsDir, f);
        if (fs.statSync(absolutePath).isFile()) {
          localFiles.push({
            urlPath: `/src/mobile apps/${f}`,
            absolutePath
          });
        }
      }
    }

    if (fs.existsSync(publicDir)) {
      const files = fs.readdirSync(publicDir);
      for (const f of files) {
        if (f === "Asia Link Services Company Profile.pdf" || f.startsWith("hero_background.") || f.startsWith("company_logo") || f === "favicon.png") {
          localFiles.push({
            urlPath: `/${f}`,
            absolutePath: path.join(publicDir, f)
          });
        }
      }
    }

    const filesCol = collection(dbFirebase, "uploaded_files");
    const snapshot = await getDocs(filesCol);
    const remoteDocIds = new Set<string>(snapshot.docs.map(docSnap => docSnap.id));

    for (const file of localFiles) {
      const docId = encodeURIComponent(file.urlPath);

      if (forceUploadAll || !remoteDocIds.has(docId)) {
        console.log(`[FILE SYNC] Uploading local file to Firestore: ${file.urlPath}`);
        try {
          const buffer = fs.readFileSync(file.absolutePath);
          const ext = path.extname(file.absolutePath).replace(".", "");
          let mime = "application/octet-stream";
          if (ext === "pdf") mime = "application/pdf";
          else if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) mime = `image/${ext}`;
          
          const base64Data = `data:${mime};base64,` + buffer.toString("base64");
          await saveUploadedFileToFirebase(file.urlPath, base64Data);
        } catch (e: any) {
          console.error(`[FILE SYNC] Failed to upload ${file.urlPath}:`, e.message);
        }
      }
    }
  } catch (err: any) {
    console.error("[FILE SYNC] Failed to push files to Firestore:", err.message);
  }
}
