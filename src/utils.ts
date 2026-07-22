// Utility functions for file path obfuscation and deobfuscation
const SALT = "asialink_secure_attachment_token";

/**
 * Obfuscates a relative file path (e.g. "/src/images/gallery/123.jpg") into a clean, secure hex token.
 * This completely hides directory structures, categories, and original filenames from public URLs.
 */
export function obfuscatePath(filePath: string): string {
  if (!filePath) return "";
  let clean = filePath.trim();
  
  // Strip any leading origin or double slashes
  if (clean.includes("://")) {
    try {
      const url = new URL(clean);
      clean = url.pathname;
    } catch (e) {
      // fallback
    }
  }

  // Map standard dynamic paths to short prefixes to minimize token length
  if (clean.startsWith("/src/images/")) {
    clean = "img:" + clean.slice("/src/images/".length);
  } else if (clean.startsWith("/uploads/")) {
    clean = "img:" + clean.slice("/uploads/".length);
  } else if (clean === "/Asia Link Services Company Profile.pdf" || clean.endsWith("/Asia Link Services Company Profile.pdf")) {
    clean = "pdf:profile";
  } else if (clean.startsWith("/")) {
    clean = "raw:" + clean.slice(1);
  } else {
    clean = "raw:" + clean;
  }

  // Convert characters to XORed hexadecimal tokens
  let result = "";
  for (let i = 0; i < clean.length; i++) {
    const charCode = clean.charCodeAt(i) ^ SALT.charCodeAt(i % SALT.length);
    result += charCode.toString(16).padStart(2, "0");
  }
  return result;
}

/**
 * Deobfuscates a secure hex token back into the original relative path.
 * Validates prefixes to prevent arbitrary file traversal/access.
 */
export function deobfuscatePath(obfuscated: string): string {
  if (!obfuscated || obfuscated.length % 2 !== 0) return "";
  
  let decrypted = "";
  try {
    for (let i = 0; i < obfuscated.length; i += 2) {
      const hex = obfuscated.substring(i, i + 2);
      const charCode = parseInt(hex, 16) ^ SALT.charCodeAt((i / 2) % SALT.length);
      decrypted += String.fromCharCode(charCode);
    }
  } catch (e) {
    return "";
  }

  // Map short prefixes back to standard filesystem directories
  if (decrypted.startsWith("img:")) {
    const sub = decrypted.slice(4);
    // Sanity check to prevent path traversal
    if (sub.includes("..") || sub.startsWith("/") || sub.startsWith("\\")) {
      return "";
    }
    return "/src/images/" + sub;
  } else if (decrypted === "pdf:profile") {
    return "/Asia Link Services Company Profile.pdf";
  } else if (decrypted.startsWith("raw:")) {
    const sub = decrypted.slice(4);
    if (sub.includes("..") || sub.startsWith("/") || sub.startsWith("\\")) {
      return "";
    }
    return "/" + sub;
  }
  return "";
}

/**
 * Given a file path, returns the secure obfuscated URL if appropriate.
 * Leaves standard external links, SVG icons, and third-party assets untouched.
 */
export function getAttachmentUrl(filePath: string | undefined | null): string {
  if (!filePath) return "";
  
  let clean = filePath.trim();
  
  // If it's a full URL containing a protocol, check if it points to one of our local routes
  if (clean.includes("://")) {
    try {
      const url = new URL(clean);
      const pathname = url.pathname;
      if (
        pathname.startsWith("/src/images/") ||
        pathname.startsWith("/uploads/") ||
        pathname.startsWith("/src/mobile apps/") ||
        pathname === "/Asia Link Services Company Profile.pdf" ||
        pathname.endsWith("/Asia Link Services Company Profile.pdf")
      ) {
        const token = obfuscatePath(pathname);
        return `/attachments/${token}`;
      }
    } catch (e) {
      // fallback
    }
  }

  // If already an obfuscated URL or base64, return as is
  if (clean.startsWith("/attachments/") || clean.startsWith("data:")) {
    return clean;
  }

  // If it's an external link, return as is
  if (clean.startsWith("http")) {
    return clean;
  }

  // Only obfuscate our dynamic local attachments & profile PDFs
  if (
    clean.startsWith("/src/images/") ||
    clean.startsWith("/uploads/") ||
    clean.startsWith("/src/mobile apps/") ||
    clean === "/Asia Link Services Company Profile.pdf" ||
    clean.endsWith("/Asia Link Services Company Profile.pdf")
  ) {
    const token = obfuscatePath(clean);
    return `/attachments/${token}`;
  }

  return clean;
}

/**
 * Recursively traverses any JSON/JS object and obfuscates any matching attachment paths.
 */
export function obfuscatePathsInObject(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === "string") {
    return getAttachmentUrl(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => obfuscatePathsInObject(item));
  }
  
  if (typeof obj === "object") {
    const copy: any = {};
    for (const key of Object.keys(obj)) {
      copy[key] = obfuscatePathsInObject(obj[key]);
    }
    return copy;
  }
  
  return obj;
}

/**
 * Recursively traverses any JSON/JS object and deobfuscates any secure attachment URLs back to physical paths.
 */
export function deobfuscatePathsInObject(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === "string") {
    if (obj.startsWith("/attachments/")) {
      const parts = obj.split("/attachments/")[1];
      const token = parts.split("?")[0]; // ignore query string timestamps like ?t=...
      const decoded = deobfuscatePath(token);
      if (decoded) {
        return decoded;
      }
    }
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => deobfuscatePathsInObject(item));
  }
  
  if (typeof obj === "object") {
    const copy: any = {};
    for (const key of Object.keys(obj)) {
      copy[key] = deobfuscatePathsInObject(obj[key]);
    }
    return copy;
  }
  
  return obj;
}

