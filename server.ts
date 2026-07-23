import dotenv from "dotenv";
dotenv.config({ override: true });

import express from "express";
import compression from "compression";
import path from "path";
import fs from "fs";
import os from "os";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import AdmZip from "adm-zip";
import { db, initializeDatabase, getFirebaseConfig, initializeFirebase, getFirebaseConnectionStatus, syncFirebaseWithLocal, verifyPassword, saveUploadedFileToFirebase, deleteUploadedFileFromFirebase, setWipingActive, getSentEmails, saveSentEmails } from "./db/database.js";
import { deobfuscatePath, deobfuscatePathsInObject, obfuscatePathsInObject, getAttachmentUrl } from "./src/utils.js";

function getEmailTemplate(title: string, subtitle: string, contentHtml: string, unsubscribeLink?: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="color-scheme" content="light dark">
      <meta name="supported-color-schemes" content="light dark">
      <title>${title}</title>
      <style>
        :root {
          color-scheme: light dark;
          supported-color-schemes: light dark;
        }
        body {
          font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
          background-color: #f1f5f9;
          margin: 0;
          padding: 0;
          -webkit-font-smoothing: antialiased;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
          border: 1px solid #e2e8f0;
        }
        .header {
          background-color: #f8fafc;
          padding: 32px 24px;
          text-align: center;
          border-top: 4px solid #e31e24;
          border-bottom: 1px solid #e2e8f0;
        }
        .header h1 {
          margin: 0;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.025em;
          text-transform: uppercase;
          color: #0f172a;
        }
        .header p {
          margin: 6px 0 0 0;
          font-size: 13px;
          color: #64748b;
          font-weight: 500;
        }
        .body {
          padding: 32px 24px;
          color: #334155;
          line-height: 1.6;
          font-size: 15px;
          background-color: #ffffff;
        }
        .section-title {
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          margin-top: 0;
          margin-bottom: 16px;
          border-bottom: 1px solid #f1f5f9;
          padding-bottom: 8px;
        }
        .info-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
          font-size: 14px;
        }
        .info-table th {
          background-color: #f8fafc;
          color: #64748b;
          text-align: left;
          padding: 10px 12px;
          border-bottom: 1px solid #e2e8f0;
          width: 35%;
          font-weight: 600;
        }
        .info-table td {
          padding: 10px 12px;
          border-bottom: 1px solid #e2e8f0;
          color: #1e293b;
        }
        .message-box {
          background-color: #f8fafc;
          border-left: 4px solid #3b82f6;
          padding: 16px;
          border-radius: 4px;
          margin: 20px 0;
          font-style: italic;
          color: #475569;
        }
        .button-container {
          text-align: center;
          margin: 30px 0 10px;
        }
        .button {
          background-color: #e31e24;
          color: #ffffff !important;
          padding: 12px 24px;
          text-decoration: none;
          font-weight: 600;
          border-radius: 6px;
          display: inline-block;
          font-size: 14px;
          box-shadow: 0 2px 4px rgba(227, 30, 36, 0.2);
        }
        .footer {
          background-color: #f8fafc;
          padding: 24px;
          text-align: center;
          font-size: 12px;
          color: #64748b;
          border-top: 1px solid #e2e8f0;
        }
        .footer p {
          margin: 4px 0;
        }
        .footer a {
          color: #1e293b;
          text-decoration: underline;
        }

        /* Extremely robust dark mode theme overrides for major email clients */
        @media (prefers-color-scheme: dark) {
          :root {
            color-scheme: dark;
            supported-color-schemes: dark;
          }
          body {
            background-color: #0f172a !important;
            color: #cbd5e1 !important;
          }
          .body-wrapper {
            background-color: #0f172a !important;
          }
          .container {
            background-color: #1e293b !important;
            border-color: #334155 !important;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.5) !important;
          }
          .header {
            background-color: #1e293b !important;
            border-bottom-color: #334155 !important;
          }
          .header h1 {
            color: #f1f5f9 !important;
          }
          .header p {
            color: #94a3b8 !important;
          }
          .body {
            background-color: #1e293b !important;
            color: #cbd5e1 !important;
          }
          .section-title {
            color: #f1f5f9 !important;
            border-bottom-color: #334155 !important;
          }
          .info-table th {
            background-color: #0f172a !important;
            color: #94a3b8 !important;
            border-bottom-color: #334155 !important;
          }
          .info-table td {
            color: #e2e8f0 !important;
            border-bottom-color: #334155 !important;
          }
          .message-box {
            background-color: #0f172a !important;
            color: #cbd5e1 !important;
            border-left-color: #e31e24 !important;
          }
          .reply-box {
            background-color: #0f172a !important;
            color: #cbd5e1 !important;
            border-left-color: #3b82f6 !important;
          }
          .footer {
            background-color: #0f172a !important;
            color: #94a3b8 !important;
            border-top-color: #334155 !important;
          }
          .footer p, .footer span, .footer b {
            color: #94a3b8 !important;
          }
          .employer-box {
            background-color: #064e3b !important;
            border-color: #065f46 !important;
          }
          .employer-title {
            color: #6ee7b7 !important;
          }
          .employer-text {
            color: #cbd5e1 !important;
          }
          .signature-box {
            border-top-color: #334155 !important;
            color: #94a3b8 !important;
          }
          .signature-title {
            color: #f1f5f9 !important;
          }
          .contact-link-inline {
            color: #f87171 !important;
          }
          /* Universal overrides inside .body to make sure inline-styled values behave */
          .body p, .body td, .body th, .body h2, .body h3, .body h4, .body span, .body div {
            color: #cbd5e1 !important;
          }
          .body b, .body strong {
            color: #f1f5f9 !important;
          }
          .body a {
            color: #38bdf8 !important;
          }
          .footer a {
            color: #38bdf8 !important;
          }
        }
      </style>
    </head>
    <body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 0; -webkit-font-smoothing: antialiased;">
      <!-- Outer wrapper to help some webmails center and set dark backgrounds -->
      <div style="background-color: #f1f5f9; width: 100%; table-layout: fixed; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;" class="body-wrapper">
        <div class="container" style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03); border: 1px solid #e2e8f0;">
          <div class="header" style="background-color: #f8fafc; padding: 32px 24px; text-align: center; border-top: 4px solid #e31e24; border-bottom: 1px solid #e2e8f0;">
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.025em; text-transform: uppercase;">${title}</h1>
            <p style="margin: 6px 0 0 0; font-size: 13px; font-weight: 500;">${subtitle}</p>
          </div>
          <div class="body" style="padding: 32px 24px; line-height: 1.6; font-size: 15px; background-color: #ffffff;">
            ${contentHtml}
          </div>
          <div class="footer" style="background-color: #f8fafc; padding: 24px; text-align: center; font-size: 12px; border-top: 1px solid #e2e8f0;">
            <p style="margin: 4px 0; font-weight: bold;">Asia Link Services Ltd.</p>
            <p style="margin: 4px 0;">International Recruitment & Manpower Sourcing Sensation</p>
            <p style="margin: 4px 0;">&copy; 2026 Asia Link Services. All rights reserved.</p>
            <p style="margin: 12px 0 0 0; font-size: 10px;">This is an automated correspondence. Please contact support if you received this in error.</p>
            ${unsubscribeLink ? `<p style="margin: 12px 0 0 0; font-size: 11px;"><a href="${unsubscribeLink}" style="text-decoration: underline;">Click here to unsubscribe instantly</a></p>` : ""}
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

async function startServer() {
  // --- Admin Authentication & SMTP Configuration Store ---
  const configStore = {
    adminEmail: process.env.ADMIN_EMAIL || "admin@asialink.com",
    adminPassword: process.env.ADMIN_PASSWORD || "Admin119Password!",
    smtpUser: process.env.SMTP_USER || "sender@gmail.com",
    smtpPass: process.env.SMTP_PASS || "",
    smtpHost: process.env.SMTP_HOST || "smtp.gmail.com",
    smtpPort: parseInt(process.env.SMTP_PORT || "465", 10),
    smtpSecure: process.env.SMTP_SECURE !== "false",
    securityQuestions: [
      { question: "What was the name of your first pet?", answer: "" },
      { question: "What is your mother's maiden name?", answer: "" },
      { question: "In which city were you born?", answer: "" }
    ],
    maintenanceMode: false
  };

  let activeResetOTP: { code: string, expiresAt: number, email: string } | null = null;

  const createSmtpTransporter = () => {
    const host = (configStore.smtpHost || "smtp.gmail.com").trim();
    const port = configStore.smtpPort || 465;
    const secure = configStore.smtpSecure !== false;

    if (host === "smtp.gmail.com" && port === 465) {
      return nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: configStore.smtpUser,
          pass: configStore.smtpPass
        }
      });
    }

    return nodemailer.createTransport({
      host: host,
      port: port,
      secure: secure,
      auth: {
        user: configStore.smtpUser,
        pass: configStore.smtpPass
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  };

  // Synchronous config loader - priority is given to saved disk configurations (user-updated credentials), falling back to process.env variables and hardcoded defaults
  function reloadAdminConfig() {
    try {
      const parsed = db.getAdminConfig();
      if (parsed) {
        if (parsed.adminEmail) {
          configStore.adminEmail = parsed.adminEmail;
        }
        if (parsed.adminPassword) {
          configStore.adminPassword = parsed.adminPassword;
        }
        if (parsed.smtpUser !== undefined) {
          configStore.smtpUser = parsed.smtpUser;
        }
        if (parsed.smtpPass !== undefined) {
          configStore.smtpPass = parsed.smtpPass;
        }
        if (parsed.smtpHost !== undefined) {
          configStore.smtpHost = parsed.smtpHost;
        }
        if (parsed.smtpPort !== undefined) {
          configStore.smtpPort = parseInt(parsed.smtpPort, 10) || 465;
        }
        if (parsed.smtpSecure !== undefined) {
          configStore.smtpSecure = parsed.smtpSecure !== false;
        }
        if (parsed.securityQuestions !== undefined && Array.isArray(parsed.securityQuestions)) {
          configStore.securityQuestions = parsed.securityQuestions;
        }
        if (parsed.maintenanceMode !== undefined) {
          configStore.maintenanceMode = !!parsed.maintenanceMode;
        }
      }
    } catch (err) {
      console.error("Failed to load admin config:", err);
    }
  }

  // Initialize our persistent JSON database
  await initializeDatabase();
  reloadAdminConfig();

  async function sendSecurityAlertEmail(email: string, title: string, description: string) {
    if (configStore.smtpUser && configStore.smtpPass) {
      try {
        const transporter = createSmtpTransporter();

        const mailHtml = `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; color: #334155;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h2 style="color: #e31e24; margin: 0; font-size: 24px; font-weight: 800;">Asia Link Security Hub</h2>
              <p style="font-size: 14px; color: #64748b; margin: 4px 0 0 0;">Administrative Security Notification</p>
            </div>
            <div style="padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 20px;">
              <h3 style="margin-top: 0; color: #0f172a; font-size: 16px;">${title}</h3>
              <p style="font-size: 13.5px; line-height: 1.6; color: #334155;">${description}</p>
              <p style="font-size: 12px; color: #94a3b8; margin: 16px 0 0 0;">Timestamp: ${new Date().toLocaleString()}</p>
            </div>
            <p style="font-size: 13px; color: #64748b; line-height: 1.5;">If you performed this action, no further steps are required. If you did not authorize this change, please contact system support or perform an immediate recovery reset.</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
            <p style="font-size: 11px; color: #94a3b8; text-align: center;">Asia Link Services (P.) Ltd. Kathmandu, Nepal</p>
          </div>
        `;

        await transporter.sendMail({
          from: `"Asia Link Security Hub" <${configStore.smtpUser}>`,
          to: email,
          subject: `[SECURITY ALERT] ${title}`,
          html: mailHtml
        });
        console.log(`[SECURITY ALERT EMAIL] Dispatched alert to ${email}: "${title}"`);
      } catch (err: any) {
        console.error("[SECURITY ALERT EMAIL] Failed to send via SMTP:", err.message);
      }
    } else {
      console.log(`[SECURITY ALERT EMAIL SIMULATOR] Alert for ${email}: "${title}" - ${description} (SMTP not configured)`);
    }
  }

  function parseUserAgent(userAgentString: string) {
    const ua = userAgentString || "";
    let browser = "Unknown Browser";
    let os = "Unknown OS";
    let device = "Desktop";

    // Simple OS detection
    if (/windows/i.test(ua)) {
      os = "Windows";
    } else if (/macintosh|mac os x/i.test(ua)) {
      os = "macOS";
    } else if (/android/i.test(ua)) {
      os = "Android";
      device = "Mobile Device";
    } else if (/iphone|ipad|ipod/i.test(ua)) {
      os = "iOS";
      device = /ipad/i.test(ua) ? "iPad" : "iPhone";
    } else if (/linux/i.test(ua)) {
      os = "Linux";
    }

    // Simple Browser detection
    if (/edg/i.test(ua)) {
      browser = "Microsoft Edge";
    } else if (/chrome|crios/i.test(ua) && !/opr|opios|edg/i.test(ua)) {
      browser = "Google Chrome";
    } else if (/firefox|fxios/i.test(ua)) {
      browser = "Mozilla Firefox";
    } else if (/safari/i.test(ua) && !/chrome|crios|opr|opios|edg/i.test(ua)) {
      browser = "Apple Safari";
    } else if (/opr/i.test(ua)) {
      browser = "Opera";
    }

    return { browser, os, device, raw: ua };
  }

  async function getIPLocation(ipAddress: string) {
    const ip = ipAddress.trim();
    // Clean IPv6 loopback or local mapped IPv4 addresses
    if (!ip || ip === "::1" || ip === "127.0.0.1" || ip.startsWith("fe80") || ip.startsWith("10.") || ip.startsWith("192.168.")) {
      return {
        country: "Localhost / Intranet",
        region: "Private Network",
        city: "Local Development Server",
        isp: "Localhost Loopback",
        ip
      };
    }

    try {
      // Let's call ip-api.com (free, no key needed for public use)
      const res = await fetch(`http://ip-api.com/json/${ip}`);
      if (res.ok) {
        const data = await res.json() as any;
        if (data && data.status === "success") {
          return {
            country: data.country || "Unknown Country",
            region: data.regionName || "Unknown Region",
            city: data.city || "Unknown City",
            isp: data.isp || "Unknown ISP",
            zip: data.zip || "",
            ip
          };
        }
      }
    } catch (err: any) {
      console.warn(`[IP GEOLOCATION] Failed to geolocate IP ${ipAddress}:`, err.message);
    }

    try {
      const res = await fetch(`http://ipwho.is/${ip}`);
      if (res.ok) {
        const data = await res.json() as any;
        if (data && data.success) {
          return {
            country: data.country || "Unknown Country",
            region: data.region || "Unknown Region",
            city: data.city || "Unknown City",
            isp: data.connection?.isp || "Unknown ISP",
            zip: data.postal || "",
            ip
          };
        }
      }
    } catch (err: any) {
      console.warn(`[IP GEOLOCATION] Fallback geolocate IP ${ipAddress} failed:`, err.message);
    }

    return {
      country: "Unknown Country",
      region: "Unknown Region",
      city: "Unknown City",
      isp: "Unknown ISP",
      ip
    };
  }

  async function sendLoginFailureAlertEmail(
    email: string,
    attempts: number,
    userAgentInfo: { browser: string; os: string; device: string; raw: string },
    locationInfo: { country: string; region: string; city: string; isp: string; zip?: string; ip: string }
  ) {
    const title = "Urgent: Multiple Failed Login Attempts Detected";
    const mailHtml = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #fca5a5; border-radius: 12px; color: #334155; background-color: #fef2f2;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="display: inline-block; background-color: #fee2e2; border: 2px solid #ef4444; color: #b91c1c; font-size: 32px; width: 64px; height: 64px; line-height: 64px; border-radius: 50%; font-weight: bold; margin-bottom: 12px;">⚠️</div>
          <h2 style="color: #b91c1c; margin: 0; font-size: 24px; font-weight: 800;">Security Intrusion Warning</h2>
          <p style="font-size: 14px; color: #7f1d1d; margin: 4px 0 0 0; font-weight: bold;">Unresolved Administrative Access Failures</p>
        </div>
        
        <div style="padding: 18px; background: #ffffff; border: 1px solid #fee2e2; border-radius: 10px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <p style="font-size: 14px; line-height: 1.6; color: #374151; margin-top: 0;">
            This email is sent automatically because someone has entered an <strong>incorrect password ${attempts} consecutive times</strong> while trying to sign in to the Asia Link Services Control Hub.
          </p>
          
          <h3 style="color: #991b1b; font-size: 15px; margin: 20px 0 10px 0; border-bottom: 1px solid #fee2e2; padding-bottom: 6px;">Intruder's Environment Details:</h3>
          
          <table style="width: 100%; border-collapse: collapse; font-size: 13.5px; color: #4b5563;">
            <tr>
              <td style="padding: 8px 4px; font-weight: bold; width: 140px; color: #1f2937;">IP Address:</td>
              <td style="padding: 8px 4px; font-family: monospace; font-weight: bold; color: #b91c1c;">${locationInfo.ip}</td>
            </tr>
            <tr>
              <td style="padding: 8px 4px; font-weight: bold; color: #1f2937;">Location:</td>
              <td style="padding: 8px 4px; color: #111827; font-weight: 500;">
                ${locationInfo.city}, ${locationInfo.region}, ${locationInfo.country} ${locationInfo.zip ? `(ZIP: ${locationInfo.zip})` : ""}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 4px; font-weight: bold; color: #1f2937;">Internet Provider:</td>
              <td style="padding: 8px 4px;">${locationInfo.isp}</td>
            </tr>
            <tr>
              <td style="padding: 8px 4px; font-weight: bold; color: #1f2937;">Device Type:</td>
              <td style="padding: 8px 4px;">${userAgentInfo.device} (${userAgentInfo.os})</td>
            </tr>
            <tr>
              <td style="padding: 8px 4px; font-weight: bold; color: #1f2937;">Browser:</td>
              <td style="padding: 8px 4px;">${userAgentInfo.browser}</td>
            </tr>
            <tr>
              <td style="padding: 8px 4px; font-weight: bold; color: #1f2937; vertical-align: top;">Raw User Agent:</td>
              <td style="padding: 8px 4px; font-family: monospace; font-size: 11px; color: #6b7280; line-height: 1.4; word-break: break-all;">
                ${userAgentInfo.raw}
              </td>
            </tr>
          </table>
          
          <div style="margin-top: 20px; padding: 12px; background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; font-size: 12.5px; color: #92400e; line-height: 1.5;">
            <strong>Security Action Recommended:</strong> If you did not authorize or initiate these failed attempts, a malicious third-party may be attempting a brute-force attack on your account. Please change your password to a highly secure, unique pass-phrase and ensure your security recovery questions are fully set up.
          </div>
          
          <p style="font-size: 11px; color: #9ca3af; margin: 16px 0 0 0;">Timestamp: ${new Date().toLocaleString()}</p>
        </div>
        
        <p style="font-size: 12px; color: #7f1d1d; line-height: 1.5; text-align: center;">
          This is an automated administrative warning from the Asia Link Control Hub security firewall.
        </p>
        <hr style="border: none; border-top: 1px solid #fee2e2; margin: 20px 0;" />
        <p style="font-size: 11px; color: #9ca3af; text-align: center;">Asia Link Services (P.) Ltd. Kathmandu, Nepal</p>
      </div>
    `;

    if (configStore.smtpUser && configStore.smtpPass) {
      try {
        const transporter = createSmtpTransporter();

        await transporter.sendMail({
          from: `"Asia Link Security Firewall" <${configStore.smtpUser}>`,
          to: email,
          subject: `[SECURITY ALERT] ${title}`,
          html: mailHtml
        });
        console.log(`[SECURITY FAILURE ALERT] Login failure notification sent via SMTP to admin: ${email}`);
      } catch (err: any) {
        console.error("[SECURITY FAILURE ALERT] Failed to send login failure email via SMTP:", err.message);
      }
    } else {
      console.log(`[SECURITY FAILURE ALERT SIMULATOR] Alert sent to ${email}:\nTitle: ${title}\nAttempts: ${attempts}\nIP: ${locationInfo.ip}\nLocation: ${locationInfo.city}, ${locationInfo.country}\nBrowser: ${userAgentInfo.browser}\nDevice: ${userAgentInfo.device}\n(SMTP not configured)`);
    }
  }

  const app = express();
  const PORT = 3000;

  // Protect backend by disabling the X-Powered-By header (prevents fingerprinting)
  app.disable("x-powered-by");

  // Enable GZIP compression to significantly reduce transferred file size and speed up site loading
  app.use(compression());

  // Professional-grade HTTP Security Headers Middleware
  app.use((req, res, next) => {
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    
    // Only apply HSTS in production to enforce HTTPS and prevent MITM attacks
    if (process.env.NODE_ENV === "production") {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    }
    next();
  });

  // Comprehensive HTTP Request Logging Middleware (Prints detailed logs directly to terminal)
  app.use((req, res, next) => {
    const startTime = Date.now();
    const ip = (req.headers["x-forwarded-for"] as string || req.socket.remoteAddress || "unknown").split(",")[0].trim();
    
    res.on("finish", () => {
      const duration = Date.now() - startTime;
      const status = res.statusCode;
      
      // Filter out log spam for successful CMS data reads
      if (req.originalUrl === "/api/cms" && req.method === "GET" && status < 400) {
        return;
      }
      
      // Color coding for status codes in terminal
      let statusColor = "\x1b[32m"; // Green for 2xx
      if (status >= 500) {
        statusColor = "\x1b[31m"; // Red for 5xx
      } else if (status >= 400) {
        statusColor = "\x1b[33m"; // Yellow for 4xx
      } else if (status >= 300) {
        statusColor = "\x1b[36m"; // Cyan for 3xx
      }
      const resetColor = "\x1b[0m";
      const timestamp = new Date().toISOString();
      
      console.log(`[${timestamp}] IP: ${ip} | ${req.method} ${req.originalUrl} -> ${statusColor}${status}${resetColor} (${duration}ms)`);
    });
    next();
  });

  // Simple and highly robust in-memory rate limiting implementation to defend against spam, brute force, and abuse
  const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
  
  function createRateLimiter(windowMs: number, maxRequests: number, errorMessage: string) {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      // Get the real client IP (resolving proxy chains if hosted on Cloud Run, Heroku, AWS, etc.)
      const ip = (req.headers["x-forwarded-for"] as string || req.socket.remoteAddress || "unknown").split(",")[0].trim();
      const now = Date.now();
      
      let record = rateLimitStore.get(ip);
      if (!record || now > record.resetTime) {
        record = { count: 1, resetTime: now + windowMs };
        rateLimitStore.set(ip, record);
        return next();
      }
      
      record.count += 1;
      if (record.count > maxRequests) {
        res.setHeader("Retry-After", Math.ceil((record.resetTime - now) / 1000));
        return res.status(429).json({
          success: false,
          error: errorMessage || "Too many requests. Please try again later."
        });
      }
      
      next();
    };
  }

  // Pre-configured rate limiters for critical and public-facing submission endpoints
  const adminLoginLimiter = createRateLimiter(15 * 60 * 1000, 15, "Too many login attempts. Please try again in 15 minutes.");
  const contactLimiter = createRateLimiter(15 * 60 * 1000, 15, "Too many contact/inquiry submissions. Please try again in 15 minutes.");
  const subscribeLimiter = createRateLimiter(15 * 60 * 1000, 15, "Too many subscription attempts. Please try again in 15 minutes.");
  const applicationLimiter = createRateLimiter(15 * 60 * 1000, 10, "Too many job application submissions. Please try again in 15 minutes.");

  // Make sure we can receive JSON payloads up to 500mb (for pdf, image and mobile app uploads)
  app.use(express.json({ limit: "500mb" }));
  app.use(express.urlencoded({ limit: "500mb", extended: true }));

  // Directories setup
  const publicDir = path.join(process.cwd(), "public");
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "db");
  const uploadsDir = path.join(process.cwd(), "src", "images");
  const mobileAppsDir = path.join(process.cwd(), "src", "mobile apps");
  const adminConfigPath = path.join(dataDir, "admin_config.json");

  // Create directories if they do not exist
  [
    dataDir,
    uploadsDir,
    mobileAppsDir,
  ].forEach(dir => {
    if (!fs.existsSync(dir)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch (err) {
        console.error(`Warning: Failed to create directory ${dir}:`, err);
      }
    }
  });

  // Ensure all upload subdirectories exist inside src/images
  const uploadSubdirs = ["demands", "notices", "gallery", "ourteam", "branches", "partners"];
  uploadSubdirs.forEach(subdir => {
    const fullPath = path.join(uploadsDir, subdir);
    if (!fs.existsSync(fullPath)) {
      try {
        fs.mkdirSync(fullPath, { recursive: true });
      } catch (err) {
        console.error(`Warning: Failed to create upload subdirectory ${fullPath}:`, err);
      }
    }
  });

  // Migrate legacy data folder contents if they exist
  const legacyDataDir = path.join(process.cwd(), "data");
  if (fs.existsSync(legacyDataDir)) {
    // 1. Migrate admin_config.json
    const legacyConfig = path.join(legacyDataDir, "admin_config.json");
    if (fs.existsSync(legacyConfig) && !fs.existsSync(adminConfigPath)) {
      try {
        fs.copyFileSync(legacyConfig, adminConfigPath);
        console.log("[MIGRATION] Migrated admin_config.json from legacy data folder to db folder.");
      } catch (err) {
        console.error("Failed to migrate admin_config.json:", err);
      }
    }
    // 2. Migrate PDF
    const legacyPdf = path.join(legacyDataDir, "Asia Link Services Company Profile.pdf");
    const targetPdf = path.join(publicDir, "Asia Link Services Company Profile.pdf");
    if (fs.existsSync(legacyPdf) && !fs.existsSync(targetPdf)) {
      try {
        fs.copyFileSync(legacyPdf, targetPdf);
        console.log("[MIGRATION] Migrated Company Profile PDF from legacy data folder to public folder.");
      } catch (err) {
        console.error("Failed to migrate Company Profile PDF:", err);
      }
    }
    // 3. Migrate any hero background images
    try {
      fs.readdirSync(legacyDataDir).forEach(file => {
        if (file.startsWith("hero_background.")) {
          const legacyBg = path.join(legacyDataDir, file);
          const targetBg = path.join(publicDir, file);
          if (!fs.existsSync(targetBg)) {
            fs.copyFileSync(legacyBg, targetBg);
            console.log(`[MIGRATION] Migrated hero background image (${file}) to public folder.`);
          }
        }
      });
    } catch (e) {}
  }

  // configStore and reloadAdminConfig have been moved to the top of startServer to prevent TDZ issues

  // Helper to dynamically compile company meta
  const getCompanyMetaHelper = () => {
    const companyMeta = {
      name: "Asia Link Services",
      license: "800/073/074",
      address: "Gongabu, Kathmandu, Nepal",
      phone: "+977-1-4985222",
      email: "jobasialink119@gmail.com",
      website: "https://asialinkservices.com"
    };

    try {
      const data = db.getCmsData();
      if (data) {
        if (data.contactInfo) {
          if (data.contactInfo.phone) companyMeta.phone = data.contactInfo.phone;
          if (data.contactInfo.email) companyMeta.email = data.contactInfo.email;
          if (data.contactInfo.address) companyMeta.address = data.contactInfo.address;
          if (data.contactInfo.website) companyMeta.website = data.contactInfo.website;
        }
      }
    } catch (e) {}

    return companyMeta;
  };

  // Helper to dispatch email notification to any subscriber
  const sendEmailToSubscriber = async (email: string, subject: string, htmlContent: string, unsubscribeLink?: string) => {
    if (configStore.smtpUser && configStore.smtpPass) {
      try {
        const companyMeta = getCompanyMetaHelper();
        const transporter = createSmtpTransporter();

        const fullHtml = getEmailTemplate(companyMeta.name, subject, htmlContent, unsubscribeLink);

        await transporter.sendMail({
          from: `"${companyMeta.name} Notifications" <${configStore.smtpUser}>`,
          to: email,
          replyTo: configStore.adminEmail || companyMeta.email,
          subject: subject,
          html: fullHtml
        });
        console.log(`[SMTP SUBSCRIBER] Successfully sent email to subscriber ${email}`);
      } catch (err: any) {
        console.error(`[SMTP SUBSCRIBER] Failed to send email to subscriber ${email}:`, err.message);
      }
    } else {
      console.log(`[SMTP SUBSCRIBER MOCK] SMTP not configured. Log: Sending "${subject}" to ${email}`);
    }
  };

  // Memory store for valid active admin tokens
  const sessionTokens = new Set<string>();

  // Lockout tracking per IP address to defend against brute force
  interface LockoutInfo {
    attempts: number;
    lockoutUntil: number | null;
  }
  const ipLockouts = new Map<string, LockoutInfo>();

  function getIpLockout(ip: string): LockoutInfo {
    let info = ipLockouts.get(ip);
    if (!info) {
      info = { attempts: 0, lockoutUntil: null };
      ipLockouts.set(ip, info);
    }
    // Automatically clear expired lockouts
    if (info.lockoutUntil && Date.now() >= info.lockoutUntil) {
      info.lockoutUntil = null;
      info.attempts = 0;
    }
    return info;
  }

  // Helper middleware to restrict critical mutations to authenticatedadmins only
  function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authorization = req.headers.authorization || "";
    const token = authorization.replace(/^Bearer\s+/, "").trim();
    if (!token || !sessionTokens.has(token)) {
      return res.status(401).json({ success: false, error: "Unauthorized access. Session expired or missing administrator token." });
    }
    next();
  }

  // --- API Routes ---

  // GET /api/admin/status - Query lockout status dynamically per client IP
  app.get("/api/admin/status", (req, res) => {
    try {
      const ip = (req.headers["x-forwarded-for"] as string || req.socket.remoteAddress || "unknown").split(",")[0].trim();
      const info = getIpLockout(ip);

      reloadAdminConfig();
      const storedQuestions = configStore.securityQuestions || [];
      const hasQuestions = storedQuestions.length >= 3;
      const hasAllAnswers = hasQuestions && storedQuestions.every(q => q.answer && q.answer.trim().length > 0);
      const hasSmtp = !!(configStore.smtpUser && configStore.smtpPass && configStore.smtpUser.trim() && configStore.smtpPass.trim());
      const forgotPasswordAvailable = hasSmtp || hasAllAnswers;

      if (info.lockoutUntil && Date.now() < info.lockoutUntil) {
        const remainingMs = info.lockoutUntil - Date.now();
        const remainingSeconds = Math.ceil(remainingMs / 1000);
        return res.json({ 
          locked: true, 
          lockoutUntil: info.lockoutUntil, 
          remainingSeconds,
          forgotPasswordAvailable
        });
      }
      return res.json({ locked: false, forgotPasswordAvailable });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/login with robust IP-specific lockout shield and rate limiter
  app.post("/api/admin/login", adminLoginLimiter, (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ success: false, error: "Email and password are both required." });
      }

      const ip = (req.headers["x-forwarded-for"] as string || req.socket.remoteAddress || "unknown").split(",")[0].trim();
      const info = getIpLockout(ip);

      // 1. Verify lockout timeframe for this IP
      if (info.lockoutUntil && Date.now() < info.lockoutUntil) {
        const remainingMs = info.lockoutUntil - Date.now();
        const remainingSeconds = Math.ceil(remainingMs / 1000);
        return res.status(403).json({ 
          success: false, 
          locked: true,
          lockoutUntil: info.lockoutUntil,
          remainingSeconds,
          error: `Sign-in page is locked due to 5 consecutive failed login attempts. Please retry after the 1-hour cooldown expires.` 
        });
      }

      reloadAdminConfig();

      // 2. Validate email and password matches exactly
      if (
        email.trim().toLowerCase() === configStore.adminEmail.trim().toLowerCase() && 
        verifyPassword(password, configStore.adminPassword)
      ) {
        // Success: Clear history of failures and lockout timer for this IP
        info.attempts = 0;
        info.lockoutUntil = null;

        // Generate dynamic random token
        const token = "als_" + Math.random().toString(36).substring(2) + Date.now().toString(36);
        sessionTokens.clear(); // Enforce single active session across all devices/browsers
        sessionTokens.add(token);
        return res.json({ 
          success: true, 
          token, 
          email: configStore.adminEmail,
          message: "Sign-in successful. Welcome back to Control Hub!" 
        });
      }

      // 3. Increment failures on incorrect passwords for this IP
      info.attempts += 1;
      
      if (info.attempts === 2) {
        const ua = req.headers["user-agent"] || "";
        (async () => {
          try {
            const userAgentInfo = parseUserAgent(ua);
            const locationInfo = await getIPLocation(ip);
            await sendLoginFailureAlertEmail(configStore.adminEmail, info.attempts, userAgentInfo, locationInfo);
          } catch (bgErr: any) {
            console.error("[BG SECURITY WARNING] Could not send login failure alert:", bgErr.message);
          }
        })();
      }
      
      if (info.attempts >= 5) {
        // Active 1-hour lockout for this specific IP
        info.lockoutUntil = Date.now() + 60 * 60 * 1000;
        const finalLockoutUntil = info.lockoutUntil;
        info.attempts = 0; // Reset counter for next cycle
        return res.status(403).json({
          success: false,
          locked: true,
          lockoutUntil: finalLockoutUntil,
          remainingSeconds: 3600,
          error: "CRITICAL SECURITY BREACH PREVENTED: This sign-in portal has been locked for 1 hour following 5 consecutive incorrect attempts."
        });
      }

      const remainingAttempts = 5 - info.attempts;
      return res.status(401).json({ 
        success: false, 
        remainingAttempts,
        error: `Invalid administrator email or password. Warning: ${remainingAttempts} attempts remaining before account lockout.` 
      });
    } catch (err: any) {
      console.error("Admin Login Error:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/admin/forgot-password/questions
  app.get("/api/admin/forgot-password/questions", async (req, res) => {
    try {
      reloadAdminConfig();
      const storedQuestions = configStore.securityQuestions || [];
      const hasQuestions = storedQuestions.length >= 3;
      const hasAllAnswers = hasQuestions && storedQuestions.every(q => q.answer && q.answer.trim().length > 0);
      const hasSmtp = !!(configStore.smtpUser && configStore.smtpPass && configStore.smtpUser.trim() && configStore.smtpPass.trim());

      if (!hasSmtp && !hasAllAnswers) {
        return res.status(403).json({
          success: false,
          error: "Administrative password recovery is disabled because security questions are unconfigured and SMTP credentials are not configured."
        });
      }

      if (!hasQuestions || !hasAllAnswers) {
        // DIRECTLY SEND OTP CODE!
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        activeResetOTP = {
          code,
          expiresAt: Date.now() + 10 * 60 * 1000, // valid for 10 minutes
          email: configStore.adminEmail
        };

        console.log(`[SECURITY RESET ENGINE] Direct OTP Generated for ${configStore.adminEmail} (No security questions configured): ${code}`);

        let sentViaSmtp = false;
        // Send the OTP via SMTP if configured
        if (configStore.smtpUser && configStore.smtpPass) {
          try {
            const transporter = createSmtpTransporter();

            const mailHtml = `
              <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; color: #334155;">
                <h2 style="color: #e31e24; margin-top: 0;">Asia Link Control Hub Reset Code</h2>
                <p>Hello,</p>
                <p>An administrator password reset was initiated. Because security questions are not yet configured, a direct access code has been generated.</p>
                <p>Please use the following 6-digit One-Time Password (OTP) to reset your administrative access password:</p>
                <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; padding: 16px; background: #f1f5f9; border-radius: 8px; text-align: center; margin: 24px 0; color: #0f172a;">
                  ${code}
                </div>
                <p style="font-size: 13px; color: #64748b;">This OTP code is valid for 10 minutes and is strictly confidential.</p>
                <p>If you did not make this request, please configure your administrative security questions as soon as you sign in.</p>
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
                <p style="font-size: 11px; color: #94a3b8; text-align: center;">Asia Link Services (P.) Ltd. Kathmandu, Nepal</p>
              </div>
            `;

            await transporter.sendMail({
              from: `"Asia Link Control Hub" <${configStore.smtpUser}>`,
              to: configStore.adminEmail,
              subject: "Asia Link Administrative Password Reset OTP",
              html: mailHtml
            });
            sentViaSmtp = true;
          } catch (mailErr: any) {
            console.error("[SECURITY RESET ENGINE] SMTP Send Failed:", mailErr.message);
          }
        }

        return res.json({
          success: true,
          questionsConfigured: false,
          message: sentViaSmtp 
            ? "A confidential 6-digit OTP code has been dispatched to your registered administrator email address." 
            : "No security questions are configured. OTP generated on the server (simulated).",
          simulatedOtpCode: (!configStore.smtpUser || !configStore.smtpPass) ? code : undefined
        });
      }

      // Only return the actual questions (answers are sensitive, so we omit them)
      const qs = storedQuestions.map(q => q.question);
      return res.json({ success: true, questionsConfigured: true, questions: qs });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/forgot-password/verify-answers
  app.post("/api/admin/forgot-password/verify-answers", async (req, res) => {
    try {
      reloadAdminConfig();
      const storedQuestions = configStore.securityQuestions || [];
      const hasQuestions = storedQuestions.length >= 3;
      const hasAllAnswers = hasQuestions && storedQuestions.every(q => q.answer && q.answer.trim().length > 0);
      const hasSmtp = !!(configStore.smtpUser && configStore.smtpPass && configStore.smtpUser.trim() && configStore.smtpPass.trim());

      if (!hasSmtp && !hasAllAnswers) {
        return res.status(403).json({
          success: false,
          error: "Administrative password recovery is disabled because security questions are unconfigured and SMTP credentials are not configured."
        });
      }

      const { answers } = req.body;
      if (!answers || !Array.isArray(answers) || answers.length !== 3) {
        return res.status(400).json({ success: false, error: "Three security answers are required." });
      }

      if (storedQuestions.length < 3) {
        return res.status(400).json({ success: false, error: "Security questions have not been set up in Admin settings yet." });
      }

      // Check if any stored answers are empty
      const hasUnsetAnswers = storedQuestions.some(q => !q.answer || !q.answer.trim());
      if (hasUnsetAnswers) {
        return res.status(400).json({ success: false, error: "Security answers have not been configured in Master Admin Sign-in Details yet. Please contact system support." });
      }

      // Validate all answers case-insensitively
      const allMatch = storedQuestions.every((stored, index) => {
        const userAnswer = (answers[index] || "").trim().toLowerCase();
        const storedAnswer = (stored.answer || "").trim().toLowerCase();
        return userAnswer === storedAnswer;
      });

      if (!allMatch) {
        return res.status(401).json({ success: false, error: "One or more security answers are incorrect. Please verify and try again." });
      }

      // Generate a 6-digit random code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      activeResetOTP = {
        code,
        expiresAt: Date.now() + 10 * 60 * 1000, // valid for 10 minutes
        email: configStore.adminEmail
      };

      console.log(`[SECURITY RESET ENGINE] OTP Generated for ${configStore.adminEmail}: ${code}`);

      let sentViaSmtp = false;
      // Send the OTP via SMTP if configured
      if (configStore.smtpUser && configStore.smtpPass) {
        try {
          const transporter = createSmtpTransporter();

          const mailHtml = `
            <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; color: #334155;">
              <h2 style="color: #e31e24; margin-top: 0;">Asia Link Control Hub Reset Code</h2>
              <p>Hello,</p>
              <p>You have successfully verified your security questions. Please use the following 6-digit One-Time Password (OTP) to reset your administrative access password:</p>
              <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; padding: 16px; background: #f1f5f9; border-radius: 8px; text-align: center; margin: 24px 0; color: #0f172a;">
                ${code}
              </div>
              <p style="font-size: 13px; color: #64748b;">This OTP code is valid for 10 minutes and is strictly confidential.</p>
              <p>If you did not make this request, please secure your administrative settings immediately.</p>
              <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
              <p style="font-size: 11px; color: #94a3b8; text-align: center;">Asia Link Services (P.) Ltd. Kathmandu, Nepal</p>
            </div>
          `;

          await transporter.sendMail({
            from: `"Asia Link Control Hub" <${configStore.smtpUser}>`,
            to: configStore.adminEmail,
            subject: "Asia Link Administrative Password Reset OTP",
            html: mailHtml
          });
          sentViaSmtp = true;
        } catch (mailErr: any) {
          console.error("[SECURITY RESET ENGINE] SMTP Send Failed:", mailErr.message);
        }
      }

      return res.json({
        success: true,
        message: sentViaSmtp 
          ? "Answers verified successfully. A confidential 6-digit OTP has been sent to your registered administrator email address." 
          : "Answers verified successfully. OTP generated on the server (simulated).",
        simulatedOtpCode: (!configStore.smtpUser || !configStore.smtpPass) ? code : undefined
      });

    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/forgot-password/reset
  app.post("/api/admin/forgot-password/reset", (req, res) => {
    try {
      reloadAdminConfig();
      const { otp, newPassword } = req.body;
      if (!otp || !newPassword) {
        return res.status(400).json({ success: false, error: "Both OTP and your new password are required." });
      }

      if (!activeResetOTP) {
        return res.status(400).json({ success: false, error: "No active password reset request found. Please verify your security questions first." });
      }

      if (Date.now() > activeResetOTP.expiresAt) {
        activeResetOTP = null; // Clean up expired OTP
        return res.status(400).json({ success: false, error: "The OTP code has expired (10-minute limit). Please request a new code." });
      }

      if (otp.trim() !== activeResetOTP.code) {
        return res.status(400).json({ success: false, error: "Incorrect 6-digit OTP code. Please check and try again." });
      }

      // Success! Update password
      const currentConfig = db.getAdminConfig() || {};
      const updated = {
        ...currentConfig,
        adminPassword: newPassword.trim()
      };

      db.saveAdminConfig(updated);
      const affectedEmail = configStore.adminEmail;
      reloadAdminConfig();

      // Clear the sessions and active OTP
      sessionTokens.clear();
      activeResetOTP = null;

      // Send the security alert email to the administrator
      sendSecurityAlertEmail(
        affectedEmail,
        "Administrator Access Password Recovered",
        "Your administrative access password was successfully changed using the security questions verification flow. All active login sessions have been invalidated for security purposes."
      );

      return res.json({
        success: true,
        message: "Administrative password reset successfully. You can now log in with your new password."
      });

    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/verify
  app.post("/api/admin/verify", (req, res) => {
    try {
      const authorization = req.headers.authorization || "";
      const token = authorization.replace(/^Bearer\s+/, "").trim();
      reloadAdminConfig();
      if (token && sessionTokens.has(token)) {
        return res.json({ success: true, email: configStore.adminEmail });
      }
      return res.status(401).json({ success: false, error: "Invalid/expired session token." });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/verify-password
  app.post("/api/admin/verify-password", requireAdmin, (req, res) => {
    try {
      const { password } = req.body;
      if (!password) {
        return res.status(400).json({ success: false, error: "Password is required." });
      }
      reloadAdminConfig();
      if (verifyPassword(password, configStore.adminPassword)) {
        return res.json({ success: true });
      }
      return res.status(401).json({ success: false, error: "Incorrect administrator password." });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/logout
  app.post("/api/admin/logout", (req, res) => {
    try {
      const authorization = req.headers.authorization || "";
      const token = authorization.replace(/^Bearer\s+/, "").trim();
      if (token) {
        sessionTokens.delete(token);
      }
      return res.json({ success: true, message: "Logged out effectively." });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/admin/config
  app.get("/api/admin/config", requireAdmin, (req, res) => {
    try {
      reloadAdminConfig();
      const currentFirebase = getFirebaseConfig() || {
        projectId: "",
        appId: "",
        apiKey: "",
        authDomain: "",
        firestoreDatabaseId: "(default)",
        storageBucket: "",
        messagingSenderId: "",
        measurementId: ""
      };
      return res.json({
        success: true,
        config: {
          adminEmail: configStore.adminEmail,
          adminPassword: configStore.adminPassword ? "••••••••" : "",
          smtpUser: configStore.smtpUser,
          smtpPass: configStore.smtpPass ? "••••••••" : "",
          smtpHost: configStore.smtpHost,
          smtpPort: configStore.smtpPort,
          smtpSecure: configStore.smtpSecure,
          securityQuestions: configStore.securityQuestions,
          firebase: currentFirebase,
          firebaseConnected: getFirebaseConnectionStatus(),
          maintenanceMode: configStore.maintenanceMode
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/config
  app.post("/api/admin/config", requireAdmin, (req, res) => {
    try {
      const { adminEmail, adminPassword, smtpUser, smtpPass, smtpHost, smtpPort, smtpSecure, securityQuestions } = req.body;
      
      if (!adminEmail || !adminPassword) {
        return res.status(400).json({ success: false, error: "Admin email and password are both required." });
      }

      let finalPassword = adminPassword.trim();
      if (finalPassword === "••••••••") {
        finalPassword = configStore.adminPassword;
      }

      let finalSmtpPass = smtpPass || "";
      if (finalSmtpPass === "••••••••") {
        finalSmtpPass = configStore.smtpPass;
      }

      const updated: any = {
        adminEmail: adminEmail.trim(),
        adminPassword: finalPassword,
        smtpUser: (smtpUser || "").trim(),
        smtpPass: finalSmtpPass,
        smtpHost: (smtpHost || "smtp.gmail.com").trim(),
        smtpPort: parseInt(smtpPort || "465", 10) || 465,
        smtpSecure: smtpSecure !== false
      };

      if (securityQuestions && Array.isArray(securityQuestions)) {
        updated.securityQuestions = securityQuestions;
      }

      const isPasswordChanged = finalPassword !== configStore.adminPassword;
      let isSecurityQuestionsChanged = false;
      if (securityQuestions && Array.isArray(securityQuestions)) {
        const prevQs = configStore.securityQuestions || [];
        if (prevQs.length !== securityQuestions.length) {
          isSecurityQuestionsChanged = true;
        } else {
          for (let i = 0; i < securityQuestions.length; i++) {
            if (securityQuestions[i].question !== prevQs[i]?.question || securityQuestions[i].answer !== prevQs[i]?.answer) {
              isSecurityQuestionsChanged = true;
              break;
            }
          }
        }
      }

      const oldAdminEmail = configStore.adminEmail;
      const isEmailChanged = updated.adminEmail !== oldAdminEmail;

      // Write config to disk and sync with Firestore if connected
      db.saveAdminConfig(updated);
      
      // Update our in-memory configuration state
      reloadAdminConfig();

      // Invalidate all previous session tokens so that any logged in session with previous credentials is deleted
      sessionTokens.clear();

      // Send security alert notifications if critical elements changed
      if (isPasswordChanged || isSecurityQuestionsChanged || isEmailChanged) {
        let title = "Administrative Account Settings Updated";
        let description = "Critical configurations on your administrator account have been modified:";
        const details: string[] = [];
        if (isEmailChanged) details.push(`- Registered administrator email changed from ${oldAdminEmail} to ${updated.adminEmail}`);
        if (isPasswordChanged) details.push("- Administrative access password was updated.");
        if (isSecurityQuestionsChanged) details.push("- Confidential recovery security questions & answers were updated.");
        
        description += "\n\n" + details.join("\n") + "\n\nIf you did not perform this operation, please contact security support immediately.";

        // Send alert to the previous admin email
        sendSecurityAlertEmail(oldAdminEmail, title, description);
        
        // Also send copy to the new email if it changed
        if (isEmailChanged) {
          sendSecurityAlertEmail(updated.adminEmail, title, description);
        }
      }

      return res.json({ 
        success: true, 
        message: "Root control configurations updated successfully and previous login sessions have been invalidated.",
        firebaseConnected: getFirebaseConnectionStatus()
      });
    } catch (err: any) {
      console.error("Error saving admin root controls:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // Helper to delete a local file safely if its path starts with appropriate directories
  function deleteLocalFile(fileUrl: string | undefined) {
    if (!fileUrl) return;
    // Strip any query string (e.g., ?t=123) if present
    const urlWithoutQuery = fileUrl.split("?")[0];

    // Permanently delete the file from the Firebase Firestore database as well
    deleteUploadedFileFromFirebase(urlWithoutQuery).catch(err => {
      console.error(`[FILE CLEANUP] Failed to delete ${urlWithoutQuery} from Firebase:`, err.message);
    });

    if (urlWithoutQuery.startsWith("/uploads/") || urlWithoutQuery.startsWith("uploads/")) {
      const cleanPath = urlWithoutQuery.startsWith("/") ? urlWithoutQuery.substring(9) : urlWithoutQuery.substring(8);
      const decodedPath = decodeURIComponent(cleanPath);
      const fullPath = path.join(uploadsDir, decodedPath);
      try {
        if (fs.existsSync(fullPath) && fs.lstatSync(fullPath).isFile()) {
          fs.unlinkSync(fullPath);
          // console.log(`[FILE CLEANUP] Automatically deleted persistent file: ${fullPath}`);
        }
        
        // Also try to delete from dist folder
        const distPath = path.join(process.cwd(), "dist", "src", "images", decodedPath);
        if (fs.existsSync(distPath) && fs.lstatSync(distPath).isFile()) {
          fs.unlinkSync(distPath);
          // console.log(`[FILE CLEANUP] Automatically deleted dist persistent file: ${distPath}`);
        }
      } catch (err) {
        console.error(`[FILE CLEANUP] Failed to delete persistent file ${fullPath}:`, err);
      }
    } else if (urlWithoutQuery.startsWith("/src/images/") || urlWithoutQuery.startsWith("src/images/") || urlWithoutQuery.startsWith("/src/assets/") || urlWithoutQuery.startsWith("src/assets/") || urlWithoutQuery.startsWith("/src/mobile apps/") || urlWithoutQuery.startsWith("src/mobile apps/")) {
      const cleanPath = urlWithoutQuery.startsWith("/") ? urlWithoutQuery.substring(1) : urlWithoutQuery;
      const decodedPath = decodeURIComponent(cleanPath);
      const fullPath = path.join(process.cwd(), decodedPath);
      try {
        if (fs.existsSync(fullPath) && fs.lstatSync(fullPath).isFile()) {
          fs.unlinkSync(fullPath);
          // console.log(`[FILE CLEANUP] Automatically deleted file: ${fullPath}`);
          
          // Also try to delete from dist folder
          const distPath = path.join(process.cwd(), "dist", decodedPath);
          if (fs.existsSync(distPath) && fs.lstatSync(distPath).isFile()) {
            fs.unlinkSync(distPath);
            // console.log(`[FILE CLEANUP] Automatically deleted dist file: ${distPath}`);
          }
        }
      } catch (err) {
        console.error(`[FILE CLEANUP] Failed to delete file ${fullPath}:`, err);
      }
    } else if (urlWithoutQuery.includes("hero_background.") || urlWithoutQuery.includes("favicon.") || urlWithoutQuery.includes("Company Profile.pdf") || urlWithoutQuery.includes("company_logo")) {
      let cleanName = urlWithoutQuery;
      if (cleanName.startsWith("/")) {
        cleanName = cleanName.substring(1);
      }
      const decodedName = decodeURIComponent(cleanName);
      const fullPath = path.join(publicDir, decodedName);
      try {
        if (fs.existsSync(fullPath) && fs.lstatSync(fullPath).isFile()) {
          fs.unlinkSync(fullPath);
          // console.log(`[FILE CLEANUP] Automatically deleted public file: ${fullPath}`);
        }
        // Also try to delete from dist folder
        const distPath = path.join(process.cwd(), "dist", decodedName);
        if (fs.existsSync(distPath) && fs.lstatSync(distPath).isFile()) {
          fs.unlinkSync(distPath);
          // console.log(`[FILE CLEANUP] Automatically deleted dist public file: ${distPath}`);
        }
      } catch (err) {
        console.error(`[FILE CLEANUP] Failed to delete public file ${fullPath}:`, err);
      }
    }
  }

  // Helper to compare old and new items and delete files that are no longer referenced
  function cleanupUnreferencedFiles<T extends { id: string }>(
    oldItems: T[],
    newItems: T[],
    getUrlField: (item: T) => string | undefined
  ) {
    try {
      const newItemsMap = new Map<string, T>();
      newItems.forEach(item => newItemsMap.set(item.id, item));

      oldItems.forEach(oldItem => {
        const newItem = newItemsMap.get(oldItem.id);
        const oldUrl = getUrlField(oldItem);

        if (!oldUrl) return;

        // If the item itself was deleted, or the URL field was modified/removed
        if (!newItem || getUrlField(newItem) !== oldUrl) {
          deleteLocalFile(oldUrl);
        }
      });
    } catch (err) {
      console.error("[FILE CLEANUP] Error during unreferenced files cleanup:", err);
    }
  }

  // Self-healing function to scan disk and delete any orphaned/unreferenced logo or background files
  function runStartupFileCleanup() {
    try {
      // console.log("[FILE CLEANUP] Running startup files synchronization and cleanup...");
      const cms = db.getCmsData() || {};
      
      // 1. Clean up unused company logos in publicDir
      if (fs.existsSync(publicDir)) {
        const files = fs.readdirSync(publicDir);
        files.forEach(file => {
          if (file.startsWith("company_logo_")) {
            const fileUrl = `/${file}`;
            const cleanCmsLogo = cms.logoUrl ? cms.logoUrl.split("?")[0] : "";
            if (cleanCmsLogo !== fileUrl) {
              const fullPath = path.join(publicDir, file);
              try {
                fs.unlinkSync(fullPath);
                // console.log(`[STARTUP CLEANUP] Deleted orphaned company logo: ${fullPath}`);
              } catch (e: any) {
                console.error(`[STARTUP CLEANUP] Failed to delete orphaned logo:`, e.message);
              }
            }
          }
        });
      }

      // 2. Clean up unused hero background files in publicDir and dist
      const cleanHeroBg = cms.heroBgUrl ? cms.heroBgUrl.split("?")[0] : "";
      const publicFiles = fs.existsSync(publicDir) ? fs.readdirSync(publicDir) : [];
      publicFiles.forEach(file => {
        if (file.startsWith("hero_background.")) {
          const fileUrl = `/${file}`;
          if (cleanHeroBg !== fileUrl) {
            const fullPath = path.join(publicDir, file);
            try {
              fs.unlinkSync(fullPath);
              // console.log(`[STARTUP CLEANUP] Deleted orphaned hero background from public: ${fullPath}`);
            } catch (e: any) {
              console.error(`[STARTUP CLEANUP] Failed to delete orphaned public hero background:`, e.message);
            }
          }
        }
      });

      const distDir = path.join(process.cwd(), "dist");
      if (fs.existsSync(distDir)) {
        const distFiles = fs.readdirSync(distDir);
        distFiles.forEach(file => {
          if (file.startsWith("hero_background.")) {
            const fileUrl = `/${file}`;
            if (cleanHeroBg !== fileUrl) {
              const fullPath = path.join(distDir, file);
              try {
                fs.unlinkSync(fullPath);
                // console.log(`[STARTUP CLEANUP] Deleted orphaned hero background from dist: ${fullPath}`);
              } catch (e: any) {
                console.error(`[STARTUP CLEANUP] Failed to delete orphaned dist hero background:`, e.message);
              }
            }
          }
        });
      }

      // 3. Clean up favicon.png if no logo is active
      const cleanLogoUrl = cms.logoUrl ? cms.logoUrl.split("?")[0] : "";
      if (!cleanLogoUrl) {
        const faviconPath = path.join(publicDir, "favicon.png");
        if (fs.existsSync(faviconPath)) {
          try {
            fs.unlinkSync(faviconPath);
            // console.log(`[STARTUP CLEANUP] Deleted custom favicon since company logo is not set.`);
          } catch (e: any) {
            console.error(`[STARTUP CLEANUP] Failed to delete custom favicon:`, e.message);
          }
        }
        const distFavicon = path.join(distDir, "favicon.png");
        if (fs.existsSync(distFavicon)) {
          try {
            fs.unlinkSync(distFavicon);
            // console.log(`[STARTUP CLEANUP] Deleted dist favicon since company logo is not set.`);
          } catch (e: any) {
            console.error(`[STARTUP CLEANUP] Failed to delete dist custom favicon:`, e.message);
          }
        }
      }
    } catch (err: any) {
      console.error("[STARTUP CLEANUP] General failure during startup cleanup:", err.message);
    }
  }

  // Trigger self-healing file cleanup on boot - disabled as per user instruction to not auto clean up delete/sync
  // runStartupFileCleanup();

  // POST /api/contact with spam protection rate limiter
  app.post("/api/contact", contactLimiter, async (req, res) => {
    try {
      const { name, email, phone, subject, message } = req.body;
      if (!name || !email || !phone || !subject || !message) {
        return res.status(400).json({ success: false, error: "All fields are required to submit inquiry." });
      }

      // 1. Persist the message in the contact form messages database table!
      const savedMsg = db.saveContactMessage({ name, email, phone, subject, message });

      reloadAdminConfig();

      // Dynamic Company Details setup
      const companyMeta = {
        name: "Asia Link Services (P.) Ltd.",
        license: "119/055/056",
        phone: "+977-1-4545084, 4545085",
        email: "info@asialink.com.np",
        address: "G.P.O. Box: 24707, Kathmandu, Nepal",
        website: "https://www.asialink.com.np"
      };

      try {
        const data = db.getCmsData();
        if (data) {
          if (data.contactInfo) {
            if (data.contactInfo.phone) companyMeta.phone = data.contactInfo.phone;
            if (data.contactInfo.email) companyMeta.email = data.contactInfo.email;
            if (data.contactInfo.address) companyMeta.address = data.contactInfo.address;
            if (data.contactInfo.website) companyMeta.website = data.contactInfo.website;
          }
        }
      } catch (err) {
        console.warn("Could not read company details from database in /api/contact:", err);
      }

      const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
      const hostUrl = `${protocol}://${req.get("host")}`;

      // If SMTP is configured, send a real email using nodemailer!
      if (configStore.smtpUser && configStore.smtpPass) {
        const transporter = createSmtpTransporter();

        // Professional Email to Visitor (Thank You for Reaching Out)
        const visitorHtml = getEmailTemplate(
          companyMeta.name,
          "Thank you for reaching out!",
          `
          <h2 class="section-title">We Have Received Your Message</h2>
          <p>Dear ${name},</p>
          <p>Thank you for contacting <b>${companyMeta.name}</b>. We appreciate you reaching out to us. Our client relations team has received your inquiry and is currently reviewing it.</p>
          
          <p>Here are the details of the message we received:</p>
          <table class="info-table">
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Sender Name</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${name}</td></tr>
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Email Address</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${email}</td></tr>
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Contact Phone</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${phone}</td></tr>
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Subject</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${subject}</td></tr>
          </table>
          
          <p><b>Your Message:</b></p>
          <div class="message-box" style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 16px; border-radius: 4px; margin: 20px 0; font-style: italic; color: #475569;">
            "${message.replace(/\n/g, '<br>')}"
          </div>
          
          <p>We aim to respond to all inquiries within 24 to 48 business hours. If your request is urgent, please call our support hotline directly.</p>
          
          <p>Warm regards,<br><b>The Client Relations Team</b><br>${companyMeta.name}</p>
          
          <div class="signature-box" style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 12px; color: #64748b; line-height: 1.6;">
            <p class="signature-title" style="margin: 0 0 6px 0; font-weight: 700; color: #0f172a; font-size: 13px;">${companyMeta.name}</p>
            <p style="margin: 0 0 4px 0;">Government License No: <b>${companyMeta.license}</b></p>
            <p style="margin: 0 0 4px 0;">Corporate HQ Address: ${companyMeta.address}</p>
            <p style="margin: 0 0 4px 0;">Official Telephone: ${companyMeta.phone}</p>
            <p style="margin: 0 0 4px 0;">Direct Email: <a href="mailto:${companyMeta.email}" style="color: #e31e24; text-decoration: none; font-weight: 600;">${companyMeta.email}</a></p>
          </div>
          `
        );

        // Professional Email to Admin (Notification)
        const adminHtml = getEmailTemplate(
          `${companyMeta.name} Portal`,
          "New Contact Form Inquiry",
          `
          <h2 class="section-title">New Inquiry Submitted</h2>
          <p>Hello Admin,</p>
          <p>A new visitor has submitted an inquiry through the contact form on your website. Here are the details:</p>
          
          <table class="info-table">
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Visitor Name</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${name}</td></tr>
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Email Address</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${email}</td></tr>
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Contact Phone</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${phone}</td></tr>
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Subject</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${subject}</td></tr>
            <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Submitted At</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${new Date().toLocaleString()}</td></tr>
          </table>
          
          <p><b>Message Content:</b></p>
          <div class="message-box" style="background-color: #f8fafc; border-left: 4px solid #ef4444; padding: 16px; border-radius: 4px; margin: 20px 0; color: #475569;">
            ${message.replace(/\n/g, '<br>')}
          </div>
          `
        );

        // Fire SMTP tasks asynchronously in background so client receives response instantly
        transporter.sendMail({
          from: `"${companyMeta.name}" <${configStore.smtpUser}>`,
          to: email,
          replyTo: configStore.adminEmail,
          subject: `We have received your message: ${subject}`,
          html: visitorHtml
        }).then(() => {
          console.log(`[SMTP] Dispatched contact receipt confirmation to ${email}`);
        }).catch(err => {
          console.error(`[SMTP] Failed to send contact receipt confirmation to ${email}:`, err);
        });

        transporter.sendMail({
          from: `"${name}" <${configStore.smtpUser}>`,
          to: configStore.adminEmail,
          replyTo: email,
          subject: `[${companyMeta.name} Contact Form]: ${subject}`,
          html: adminHtml
        }).then(() => {
          console.log(`[SMTP] Dispatched admin notification for contact message from ${name}`);
        }).catch(err => {
          console.error(`[SMTP] Failed to send contact admin notification for ${name}:`, err);
        });

        return res.json({ 
          success: true, 
          message: "Message received, confirmation email dispatched to visitor, and admin notified successfully in the background.",
          record: savedMsg
        });
      } else {
        // Fallback simulation when SMTP is not configured yet
        console.log(`[SMTP Not Configured] Simulating Contact Form Submission:\n`, req.body);
        return res.json({ 
          success: true, 
          message: "Message received and stored securely in database logs (Configure Gmail SMTP in Admin Panel to receive real emails).",
          record: savedMsg
        });
      }
    } catch (err: any) {
      console.error("Error sending email via SMTP:", err);
      return res.status(500).json({ 
        success: false, 
        error: `Failed to dispatch email via SMTP: ${err.message}. Please verify your Gmail sender account and App Password configuration in the Admin Panel.` 
      });
    }
  });

  // GET CMS data - Dynamically builds and combines data from our specialized databases
  app.get("/api/cms", (req, res) => {
    try {
      // Clean up any unreferenced files from disk on-demand - disabled to avoid auto deletions
      // runStartupFileCleanup();

      let cmsData: any = db.getCmsData() || {};
      
      // Dynamic self-healing of empty/missing logoUrl if company_logo.png exists
      if (!cmsData.logoUrl && fs.existsSync(path.join(publicDir, "company_logo.png"))) {
        cmsData.logoUrl = "/company_logo.png";
        try {
          db.saveCmsData(cmsData);
        } catch (saveErr) {}
      }

      // Dynamic cache-busting timestamp for company_logo.png
      if (cmsData.logoUrl && cmsData.logoUrl.startsWith("/company_logo.png")) {
        const logoPath = path.join(publicDir, "company_logo.png");
        if (fs.existsSync(logoPath)) {
          const mtime = fs.statSync(logoPath).mtimeMs;
          cmsData.logoUrl = `/company_logo.png?t=${mtime}`;
        }
      }

      // Dynamic cache-busting timestamp for heroBgUrl
      if (cmsData.heroBgUrl && cmsData.heroBgUrl.includes("hero_background.")) {
        const bgFilename = cmsData.heroBgUrl.split("?")[0].replace(/^\//, "");
        const bgPath = path.join(publicDir, bgFilename);
        if (fs.existsSync(bgPath)) {
          const mtime = fs.statSync(bgPath).mtimeMs;
          cmsData.heroBgUrl = `/${bgFilename}?t=${mtime}`;
        }
      }

      // Inject collections directly from our dynamic database files!
      cmsData.vacancies = db.getDemands();
      cmsData.notices = db.getNotices();
      cmsData.teamMembers = db.getTeam();
      cmsData.clients = db.getPartners();
      cmsData.gallery = db.getGallery();
      cmsData.branches = db.getBranches();
      
      // Inject PDF existence status dynamically
      cmsData.profilePdfUploaded = fs.existsSync(path.join(publicDir, "Asia Link Services Company Profile.pdf"));
      
      // Inject Maintenance Mode status dynamically
      cmsData.maintenanceMode = !!configStore.maintenanceMode;
      
      // Recursively obfuscate all local file paths in CMS data before sending to client
      const secureCmsData = obfuscatePathsInObject(cmsData);
      
      return res.json(secureCmsData);
    } catch (error: any) {
      console.error("Error reading CMS from database collections:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // POST CMS data - Splits payload lists and commits them to individual database collections
  app.post("/api/cms", requireAdmin, (req, res) => {
    try {
      // Deobfuscate any attachment URLs back to physical filesystem paths before saving
      const payload = deobfuscatePathsInObject(req.body);
      if (!payload || typeof payload !== "object") {
        console.warn("[BACKEND CMS] Rejected invalid CMS payload upload attempt");
        return res.status(400).json({ success: false, error: "Invalid CMS payload" });
      }

      console.log(`[BACKEND CMS] Received CMS update payload at ${new Date().toISOString()}`);

      // Read current CMS data from disk to check for changes in teamPhotoUrl and chairman message avatarUrl
      let oldCmsData: any = {};
      try {
        oldCmsData = db.getCmsData() || {};
      } catch (err) {
        console.warn("Could not read old cms data from database:", err);
      }

      const cleanCompareUrl = (url: any): string => {
        if (typeof url !== "string") return "";
        return url.split("?")[0].trim();
      };

      // Cleanup team group photo if changed or deleted
      if (oldCmsData.teamPhotoUrl && cleanCompareUrl(oldCmsData.teamPhotoUrl) !== cleanCompareUrl(payload.teamPhotoUrl)) {
        deleteLocalFile(oldCmsData.teamPhotoUrl);
      }

      // Cleanup chairman portrait photo if changed or deleted
      if (oldCmsData.chairmanMessage?.avatarUrl && cleanCompareUrl(oldCmsData.chairmanMessage.avatarUrl) !== cleanCompareUrl(payload.chairmanMessage?.avatarUrl)) {
        deleteLocalFile(oldCmsData.chairmanMessage.avatarUrl);
      }

      // Cleanup hero background image if changed or deleted
      if (oldCmsData.heroBgUrl && cleanCompareUrl(oldCmsData.heroBgUrl) !== cleanCompareUrl(payload.heroBgUrl)) {
        deleteLocalFile(oldCmsData.heroBgUrl);
        deleteUploadedFileFromFirebase(oldCmsData.heroBgUrl).catch(() => {});
      }

      // Cleanup company logo if changed or deleted
      if (oldCmsData.logoUrl && cleanCompareUrl(oldCmsData.logoUrl) !== cleanCompareUrl(payload.logoUrl)) {
        const oldClean = cleanCompareUrl(oldCmsData.logoUrl);
        const newClean = cleanCompareUrl(payload.logoUrl);
        if (!payload.logoUrl) {
          deleteLocalFile("/favicon.png");
          deleteUploadedFileFromFirebase("/favicon.png").catch(() => {});
        } else if (!oldClean.includes("company_logo") && oldClean !== "/company_logo.png" && !newClean.includes("company_logo")) {
          deleteLocalFile(oldCmsData.logoUrl);
          deleteUploadedFileFromFirebase(oldCmsData.logoUrl).catch(() => {});
        }
      }

      // Cleanup mobile apps android file if changed or deleted
      if (oldCmsData.mobileApps?.android?.fileUrl && cleanCompareUrl(oldCmsData.mobileApps.android.fileUrl) !== cleanCompareUrl(payload.mobileApps?.android?.fileUrl)) {
        deleteLocalFile(oldCmsData.mobileApps.android.fileUrl);
        deleteUploadedFileFromFirebase(oldCmsData.mobileApps.android.fileUrl).catch(() => {});
      }

      // Cleanup mobile apps ios file if changed or deleted
      if (oldCmsData.mobileApps?.ios?.fileUrl && cleanCompareUrl(oldCmsData.mobileApps.ios.fileUrl) !== cleanCompareUrl(payload.mobileApps?.ios?.fileUrl)) {
        deleteLocalFile(oldCmsData.mobileApps.ios.fileUrl);
        deleteUploadedFileFromFirebase(oldCmsData.mobileApps.ios.fileUrl).catch(() => {});
      }

      // 1. Separate out the dynamic lists and write them to our specialized database tables!
      if (Array.isArray(payload.vacancies)) {
        const oldDemands = db.getDemands();
        cleanupUnreferencedFiles(oldDemands, payload.vacancies, (v) => v.demandLetterUrl);
        
        // Cascade delete applications and their attachments if the associated demand is deleted
        const newIds = new Set(payload.vacancies.map((v: any) => v.id));
        const deletedDemands = oldDemands.filter(d => !newIds.has(d.id));
        if (deletedDemands.length > 0) {
          const apps = db.getApplications();
          deletedDemands.forEach(deletedDemand => {
            const appsToDelete = apps.filter(a => a.selectedJobTitle === deletedDemand.title);
            appsToDelete.forEach(targetApp => {
              // Delete related files
              const fileFields = [targetApp.photoUrl, targetApp.passportUrl, targetApp.cvUrl];
              fileFields.forEach(fileUrl => {
                if (fileUrl) {
                  deleteLocalFile(fileUrl);
                  deleteUploadedFileFromFirebase(fileUrl).catch(() => {});
                }
              });
              // Delete the database record for this application
              db.deleteApplication(targetApp.id);
              console.log(`[CASCADE CLEANUP] Deleted application ${targetApp.id} for job "${targetApp.selectedJobTitle}"`);
            });
          });
        }

        // Detect newly listed vacancies to send email alerts to active subscribers
        const oldDemandIds = new Set(oldDemands.map(d => d.id));
        const newDemands = payload.vacancies.filter((v: any) => !oldDemandIds.has(v.id));

        db.saveDemands(payload.vacancies);

        if (newDemands.length > 0) {
          const activeSubs = db.getSubscribers().filter(s => s.status === "active");
          if (activeSubs.length > 0) {
            const companyMeta = getCompanyMetaHelper();
            const host = req.get("host") || "localhost:3000";
            const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";

            newDemands.forEach((d: any) => {
              const emailSubject = `New Career Alert: ${d.title} at ${d.companyName || companyMeta.name}`;

              activeSubs.forEach(sub => {
                const unsubscribeLink = `${protocol}://${host}/?unsubscribeEmail=${encodeURIComponent(sub.email)}`;
                const emailHtml = `
                  <h2 class="section-title" style="color: #0f172a; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px;">New Opportunity Opened</h2>
                  <p>Hello,</p>
                  <p>We are pleased to notify you that a new career demand has just been officially listed on our sourcing platform:</p>
                  
                  <table class="info-table" style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
                    <tr>
                      <th style="background-color: #f8fafc; color: #64748b; text-align: left; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600; width: 35%;">Designation</th>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #1e293b; font-weight: 600;">${d.title}</td>
                    </tr>
                    <tr>
                      <th style="background-color: #f8fafc; color: #64748b; text-align: left; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">Company</th>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #1e293b;">${d.companyName || "Confidential"}</td>
                    </tr>
                    <tr>
                      <th style="background-color: #f8fafc; color: #64748b; text-align: left; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">Location</th>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #1e293b;">${d.location}</td>
                    </tr>
                    <tr>
                      <th style="background-color: #f8fafc; color: #64748b; text-align: left; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">Salary & Offer</th>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #e31e24; font-weight: 600;">${d.salary || "Negotiable"}</td>
                    </tr>
                    <tr>
                      <th style="background-color: #f8fafc; color: #64748b; text-align: left; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">Contract Length</th>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #1e293b;">${d.duration || "2 Years"}</td>
                    </tr>
                  </table>

                  <div class="button-container" style="text-align: center; margin: 30px 0 10px;">
                    <a href="${protocol}://${host}/#demands" class="button" style="background-color: #e31e24; color: #ffffff !important; padding: 12px 24px; text-decoration: none; font-weight: 600; border-radius: 6px; display: inline-block; font-size: 14px; box-shadow: 0 2px 4px rgba(227, 30, 36, 0.2);">Apply Online Now</a>
                  </div>

                  <p>We invite you to log into our secure recruitment portal to check full eligibility criteria, view necessary documentation, and apply directly.</p>
                  <p>Best of luck with your application!</p>
                  
                  <p>Warm regards,<br><b>The Sourcing Operations Team</b><br>${companyMeta.name}</p>
                  <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
                  
                  <div class="button-container" style="text-align: center; margin: 20px 0;">
                    <a href="${unsubscribeLink}" class="button" style="background-color: #64748b; color: #ffffff !important; padding: 10px 20px; text-decoration: none; font-weight: 600; border-radius: 6px; display: inline-block; font-size: 12px; box-shadow: 0 2px 4px rgba(100, 116, 139, 0.2);">Unsubscribe Alerts</a>
                  </div>

                  <p style="font-size: 11px; color: #64748b; text-align: center;">You received this email because you subscribed to active career alerts. Click the button above or in the footer to unsubscribe instantly.</p>
                `;

                sendEmailToSubscriber(sub.email, emailSubject, emailHtml, unsubscribeLink);
              });
            });
          }
        }
      }
      if (Array.isArray(payload.notices)) {
        const oldNotices = db.getNotices();
        cleanupUnreferencedFiles(oldNotices, payload.notices, (n: any) => n.imageUrl || n.fileUrl);
        db.saveNotices(payload.notices);
      }
      if (Array.isArray(payload.teamMembers)) {
        const oldTeam = db.getTeam();
        cleanupUnreferencedFiles(oldTeam, payload.teamMembers, (m) => m.photoUrl);
        db.saveTeam(payload.teamMembers);
      }
      if (Array.isArray(payload.clients)) {
        const oldPartners = db.getPartners();
        cleanupUnreferencedFiles(oldPartners, payload.clients, (p) => p.logoUrl);
        db.savePartners(payload.clients);
      }
      if (Array.isArray(payload.gallery)) {
        const oldGallery = db.getGallery();
        cleanupUnreferencedFiles(oldGallery, payload.gallery, (g: any) => g.imageUrl);
        db.saveGallery(payload.gallery);
      }
      if (Array.isArray(payload.branches)) {
        const oldBranches = db.getBranches();
        cleanupUnreferencedFiles(oldBranches, payload.branches, (b: any) => b.contactPersonPhotoUrl);
        db.saveBranches(payload.branches);
      }

      // 2. Remove the heavy database arrays from the config payload so that CMS data remains lightweight
      const staticPayload = { ...payload };
      delete staticPayload.vacancies;
      delete staticPayload.notices;
      delete staticPayload.teamMembers;
      delete staticPayload.clients;
      delete staticPayload.gallery;
      delete staticPayload.branches;

      staticPayload.updatedAt = new Date().toISOString();

      // Write static part to the persistent database
      db.saveCmsData(staticPayload);

      // Trigger full database sync to Firestore for parallel app instances
      syncFirebaseWithLocal().catch(err => {
        console.warn("[BACKEND CMS] Background Firestore sync failed:", err.message);
      });

      console.log(`[BACKEND CMS] Successfully saved updated CMS data and database tables.`);

      return res.json({ success: true, message: "CMS configurations and databases updated successfully in the database." });
    } catch (error: any) {
      console.error("Error saving CMS data:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });
  
  // Helper functions to prevent spam by keeping track of sent celebration emails on the server
  const currentlySendingEmails = new Set<string>();

  function hasEmailBeenSent(key: string): boolean {
    if (currentlySendingEmails.has(key)) {
      return true;
    }
    try {
      const data = getSentEmails();
      return Array.isArray(data) && data.includes(key);
    } catch (e) {
      return false;
    }
  }

  function markEmailAsSent(key: string): void {
    try {
      const sentList = getSentEmails();
      if (!sentList.includes(key)) {
        sentList.push(key);
        saveSentEmails(sentList);
      }
    } catch (e) {
      console.error("Error saving sent_emails.json:", e);
    }
  }

  // POST /api/celebration/anniversary-email - Send anniversary thank you emails to all staff
  app.post("/api/celebration/anniversary-email", async (req, res) => {
    try {
      const { years, force } = req.body;
      const currentYear = new Date().getFullYear();
      const sentKey = `anniversary_email_sent_${currentYear}`;

      if (hasEmailBeenSent(sentKey) && !force) {
        console.log(`[CELEBRATION] Anniversary emails for ${currentYear} already sent or sending in parallel. Skipping to prevent spam.`);
        return res.json({ 
          success: true, 
          message: "Anniversary gratitude letters already dispatched to all executive staff.", 
          alreadySent: true 
        });
      }

      currentlySendingEmails.add(sentKey);

      try {
        const team = (db.getTeam() || []) as any[];
        const branches = (db.getBranches() || []) as any[];

        interface Recipient {
          email: string;
          name: string;
          type: "staff" | "branch";
          branchName?: string;
        }

        const recipients: Recipient[] = [];
        
        team.forEach(m => {
          if (m.email && m.email.trim().includes("@")) {
            recipients.push({
              email: m.email.trim(),
              name: m.name || "Valued Team Member",
              type: "staff"
            });
          }
        });

        branches.forEach(b => {
          if (b.email && b.email.trim().includes("@")) {
            recipients.push({
              email: b.email.trim(),
              name: b.contactPersonName || "Branch Representative",
              type: "branch",
              branchName: b.name || "Regional"
            });
          }
        });

        if (recipients.length === 0) {
          return res.json({ success: true, message: "No active staff or branch emails found to send anniversary wishes to.", simulated: true });
        }

        reloadAdminConfig();

        const companyMeta = {
          name: "Asia Link Services (P.) Ltd.",
          license: "119/055/056",
          phone: "+977-1-4545084, 4545085",
          email: "info@asialink.com.np",
          address: "G.P.O. Box: 24707, Kathmandu, Nepal"
        };

        try {
          const data = db.getCmsData();
        } catch (err) {}

        if (configStore.smtpUser && configStore.smtpPass) {
          const transporter = createSmtpTransporter();

          // Send to each recipient individually with isolated error boundaries
          const emailPromises = recipients.map(async (rec) => {
            let greeting = `Dear <b>${rec.name}</b>,`;
            let roleDescription = `You are the backbone of our recruitment network, connecting thousands of talented Nepali workers with life-changing global opportunities.`;
            
            if (rec.type === "branch") {
              greeting = `Dear <b>${rec.name}</b> (${rec.branchName} Branch),`;
              roleDescription = `As a vital regional branch of our agency, your local presence, administrative excellence, and candidate outreach form a cornerstone of our organization's recruitment success, connecting talented individuals with premium global opportunities.`;
            }

            const htmlContent = getEmailTemplate(
              `${years} Years of Sourcing Excellence`,
              "Thank You for Being Part of Our Journey",
              `
              <h2 class="section-title">Celebrating Our Company Anniversary!</h2>
              <p>${greeting}</p>
              <p>Today marks a major milestone as we celebrate <b>${years} Years of Excellence</b> at <b>${companyMeta.name}</b>!</p>
              
              <p>${roleDescription}</p>
              
              <p>On this auspicious occasion, we extend our heartfelt gratitude to:</p>
              <ul style="padding-left: 20px; line-height: 1.8;">
                <li>Our <b>valued global business partners</b> who place their absolute trust in our recruitment process.</li>
                <li>Our <b>dedicated branch offices & regional representatives</b> whose extensive outreach ensures exceptional candidate relations.</li>
                <li>Our <b>diligent staff members</b> whose hard work drives our day-to-day operations with zero compromise.</li>
                <li>Our <b>families, friends, and support systems</b> whose constant motivation helps us scale new heights.</li>
              </ul>

              <div class="message-box" style="background-color: #f8fafc; border-left: 4px solid #e31e24; padding: 16px; border-radius: 4px; margin: 20px 0; font-style: italic; color: #475569; text-align: center;">
                "Thank you for being the driving force behind ${years} years of authorized success, international accolades, and absolute recruitment integrity!"
              </div>

              <p>Let's continue to soar together and write the next glorious chapter of Asia Link Services.</p>
              
              <p>With highest appreciation,<br><b>The Executive Board</b><br>${companyMeta.name}</p>
              `
            );

            try {
              await transporter.sendMail({
                from: `"${companyMeta.name}" <${configStore.smtpUser}>`,
                to: rec.email,
                subject: `Happy Company Anniversary! Celebrating ${years} Years of Excellence - ${companyMeta.name}`,
                html: htmlContent
              });
              console.log(`[SMTP] Successfully dispatched anniversary email to ${rec.email} (${rec.type})`);
              return { email: rec.email, success: true, type: rec.type };
            } catch (mailErr: any) {
              console.error(`[SMTP] Failed to dispatch anniversary email to ${rec.email} (${rec.type}):`, mailErr);
              return { email: rec.email, success: false, error: mailErr.message, type: rec.type };
            }
          });

          const results = await Promise.all(emailPromises);
          const successfulEmails = results.filter(r => r.success);
          const failedEmails = results.filter(r => !r.success);

          console.log(`[CELEBRATION] Dispatched anniversary emails. Successes: ${successfulEmails.length}, Failures: ${failedEmails.length}`);
          
          if (successfulEmails.length === 0) {
            throw new Error(`All email dispatches failed. Details: ${failedEmails.map(f => `${f.email}: ${f.error}`).join(" | ")}`);
          }

          markEmailAsSent(sentKey);

          const staffCount = successfulEmails.filter(r => r.type === "staff").length;
          const branchCount = successfulEmails.filter(r => r.type === "branch").length;

          return res.json({ 
            success: true, 
            message: `Anniversary email broadcast complete. Successfully sent to ${staffCount} staff members and ${branchCount} branch offices.`, 
            count: successfulEmails.length,
            failedCount: failedEmails.length,
            failures: failedEmails
          });
        } else {
          const recipientEmails = recipients.map(r => r.email);
          console.log(`[SMTP Not Configured] Simulating Company Anniversary Emails to: ${recipientEmails.join(", ")}`);
          markEmailAsSent(sentKey);
          return res.json({ 
            success: true, 
            message: `Anniversary emails simulated successfully to ${recipients.filter(r => r.type === "staff").length} staff members and ${recipients.filter(r => r.type === "branch").length} branch offices (SMTP not configured).`, 
            simulated: true, 
            emails: recipientEmails 
          });
        }
      } finally {
        currentlySendingEmails.delete(sentKey);
      }
    } catch (err: any) {
      console.error("Anniversary Email Error:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/celebration/birthday-email - Send team birthday wish email to the celebrant
  app.post("/api/celebration/birthday-email", async (req, res) => {
    try {
      const { email, name, role, force } = req.body;
      if (!email || !email.includes("@")) {
        return res.status(400).json({ success: false, error: "Valid recipient email address is required." });
      }

      const currentYear = new Date().getFullYear();
      const team = (db.getTeam() || []) as any[];
      const matchedMember = team.find(m => m.email === email);
      const memberId = matchedMember ? matchedMember.id : email;
      const sentKey = `birthday_email_sent_${memberId}_${currentYear}`;

      if (hasEmailBeenSent(sentKey) && !force) {
        console.log(`[CELEBRATION] Birthday email for ${name} in ${currentYear} already sent or sending in parallel. Skipping to prevent spam.`);
        return res.json({ 
          success: true, 
          message: `Birthday greeting already dispatched to ${name}.`,
          alreadySent: true
        });
      }

      currentlySendingEmails.add(sentKey);

      try {
        reloadAdminConfig();

        const companyMeta = {
          name: "Asia Link Services (P.) Ltd."
        };

        try {
          const data = db.getCmsData();
        } catch (err) {}

        if (configStore.smtpUser && configStore.smtpPass) {
          const transporter = createSmtpTransporter();

          const htmlContent = getEmailTemplate(
            `Happy Birthday, ${name}!`,
            `Warmest wishes from your Asia Link family`,
            `
            <h2 class="section-title">Wishing You a Wonderful Birthday!</h2>
            <p>Dear <b>${name}</b>,</p>
            <p>Today, the entire team at <b>${companyMeta.name}</b> joins together to celebrate you! As our esteemed <b>${role || "Team Member"}</b>, your contributions, dedication, and amazing spirit make our workspace incredibly special.</p>
            
            <div class="message-box" style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 16px; border-radius: 4px; margin: 20px 0; font-style: italic; color: #475569; text-align: center;">
              "May this birthday bring you abundant joy, robust health, and grand career heights. Thank you for your continued excellence!"
            </div>

            <p>We are truly proud to have you as part of our core family. Have a fantastic day of celebration with your loved ones!</p>
            
            <p>With warm regards & warmest thoughts,<br><b>Your Asia Link Services Family</b></p>
            `
          );

          await transporter.sendMail({
            from: `"${companyMeta.name}" <${configStore.smtpUser}>`,
            to: email,
            subject: `Happy Birthday ${name}! - Warmest Wishes from ${companyMeta.name}`,
            html: htmlContent
          });

          console.log(`[CELEBRATION] Dispatched birthday email to ${name} (${email})`);
          markEmailAsSent(sentKey);
          return res.json({ success: true, message: `Birthday email successfully sent to ${name} (${email}).` });
        } else {
          console.log(`[SMTP Not Configured] Simulating birthday email to: ${name} (${email})`);
          markEmailAsSent(sentKey);
          return res.json({ success: true, message: `Birthday email simulated successfully to ${name} (SMTP not configured).`, simulated: true, email });
        }
      } finally {
        currentlySendingEmails.delete(sentKey);
      }
    } catch (err: any) {
      console.error("Birthday Email Error:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/celebration/reset-email-log - Clear all sent email logs
  app.post("/api/celebration/reset-email-log", async (req, res) => {
    try {
      saveSentEmails([]);
      return res.json({ success: true, message: "Email dispatch logs cleared successfully." });
    } catch (err: any) {
      console.error("Reset Email Log Error:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUBLIC: POST /api/applications - Candidate job applications submission with rate limit spam protection
  app.post("/api/applications", applicationLimiter, async (req, res) => {
    try {
      const { 
        fullName, email, phone, permanentAddress, temporaryAddress, 
        passportNo, dateOfBirth, academicQualification, experience, 
        selectedJobTitle, photoBase64, photoName, passportBase64, 
        passportName, cvBase64, cvName 
      } = req.body;

      if (!fullName || !email || !phone || !selectedJobTitle) {
        return res.status(400).json({ success: false, error: "Required fields (Full Name, Email, Phone, Job Title) are missing." });
      }

      // Do not store the attachments received with the application; only send them in the email.
      // Therefore, set the document URL attributes to "sent_to_email" as supported by the AdminPanel UI.
      const photoUrl = photoBase64 ? "sent_to_email" : "";
      const passportUrl = passportBase64 ? "sent_to_email" : "";
      const cvUrl = cvBase64 ? "sent_to_email" : "";

      // Save application database record
      const record = db.saveApplication({
        fullName,
        email,
        phone,
        permanentAddress: permanentAddress || "",
        temporaryAddress: temporaryAddress || "",
        passportNo: passportNo || "",
        dateOfBirth: dateOfBirth || "",
        academicQualification: academicQualification || "",
        experience: experience || "",
        selectedJobTitle,
        photoUrl,
        passportUrl,
        cvUrl
      });

      // If SMTP is configured, send emails!
      try {
        reloadAdminConfig();
        if (configStore.smtpUser && configStore.smtpPass) {
          const transporter = createSmtpTransporter();

          // Dynamic Company Details setup
          const companyMeta = {
            name: "Asia Link Services (P.) Ltd.",
            license: "119/055/056",
            phone: "+977-1-4545084, 4545085",
            email: "info@asialink.com.np",
            address: "G.P.O. Box: 24707, Kathmandu, Nepal",
            website: "https://www.asialink.com.np"
          };

          try {
            const data = db.getCmsData();
            if (data) {
              if (data.contactInfo) {
                if (data.contactInfo.phone) companyMeta.phone = data.contactInfo.phone;
                if (data.contactInfo.email) companyMeta.email = data.contactInfo.email;
                if (data.contactInfo.address) companyMeta.address = data.contactInfo.address;
                if (data.contactInfo.website) companyMeta.website = data.contactInfo.website;
              }
            }
          } catch (err) {
            console.warn("Could not read company details from database:", err);
          }

          const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
          const hostUrl = `${protocol}://${req.get("host")}`;

          // Lookup employer company details applied for
          let employerCompany = "";
          let jobLocation = "";
          let jobSalary = "";

          try {
            const demands = db.getDemands();
            const matchedVacancy = demands.find((v: any) => {
              if (v.title === selectedJobTitle) return true;
              if (v.subJobs && Array.isArray(v.subJobs)) {
                return v.subJobs.some((sub: any) => sub.jobTitle === selectedJobTitle);
              }
              return false;
            });
            if (matchedVacancy) {
              employerCompany = matchedVacancy.companyName || "";
              jobLocation = matchedVacancy.location || "";
              if (matchedVacancy.title === selectedJobTitle) {
                jobSalary = matchedVacancy.salary || "";
              } else if (matchedVacancy.subJobs && Array.isArray(matchedVacancy.subJobs)) {
                const sub = matchedVacancy.subJobs.find((s: any) => s.jobTitle === selectedJobTitle);
                if (sub) {
                  jobSalary = sub.salary || "";
                }
              }
            }
          } catch (err) {
            console.warn("Could not fetch employer company details from database:", err);
          }

          // 1. Send confirmation email to candidate
          const candidateHtml = getEmailTemplate(
            companyMeta.name,
            "Application Received Successfully",
            `
            <h2 class="section-title">Thank You For Your Application</h2>
            <p>Dear ${fullName},</p>
            <p>Thank you for submitting your application for the <b>${selectedJobTitle}</b> position. We have received your profile details and your documents have been successfully uploaded and cataloged in our sourcing database.</p>
            
            ${employerCompany ? `
            <div class="employer-box" style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; margin: 20px 0; font-size: 13px;">
              <p class="employer-title" style="margin: 0 0 8px 0; font-weight: bold; color: #166534; font-size: 14px;">Employer & Placement Details</p>
              <p class="employer-text" style="margin: 0 0 4px 0; color: #1e293b;"><b>Employer / Hiring Company:</b> ${employerCompany}</p>
              <p class="employer-text" style="margin: 0 0 4px 0; color: #1e293b;"><b>Job Location:</b> ${jobLocation || "As specified in demand letter"}</p>
              <p class="employer-text" style="margin: 0; color: #1e293b;"><b>Monthly Salary Offered:</b> ${jobSalary || "As per company standards"}</p>
            </div>
            ` : ""}

            <p>Below is a summary of the credentials you submitted:</p>
            <table class="info-table">
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Position Applied</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;"><b>${selectedJobTitle}</b></td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Full Name</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${fullName}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Email Address</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${email}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Phone Number</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${phone}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Passport Number</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${passportNo || "Not Specified"}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Date of Birth</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${dateOfBirth || "Not Specified"}</td></tr>
            </table>
            
            <p><b>Your Qualifications:</b></p>
            <p style="background: #f8fafc; padding: 12px; border-radius: 6px; font-size: 14px; margin-bottom: 16px; border: 1px solid #e2e8f0;" class="message-box">
              ${academicQualification || "Not Specified"}
            </p>
            
            <p><b>Work Experience Summary:</b></p>
            <p style="background: #f8fafc; padding: 12px; border-radius: 6px; font-size: 14px; border: 1px solid #e2e8f0;" class="message-box">
              ${experience || "Not Specified"}
            </p>
            
            <p>Our recruitment team will review your application materials (including your CV and passport copies) against the criteria of the hiring employer. If your credentials match the vacancy requirements, we will contact you for a formal interview.</p>
            
            <p>If you have any questions, feel free to visit our <a href="${hostUrl}/#/contact" class="contact-link-inline" style="color: #e31e24; font-weight: 600; text-decoration: none;">Contact Page</a> to reach our recruitment desk directly.</p>

            <p>We wish you the absolute best of luck in your career search!</p>
            
            <div class="signature-box" style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 12px; color: #64748b; line-height: 1.6;">
              <p class="signature-title" style="margin: 0 0 6px 0; font-weight: 700; color: #0f172a; font-size: 13px;">${companyMeta.name}</p>
              <p style="margin: 0 0 4px 0;">Government License No: <b>${companyMeta.license}</b></p>
              <p style="margin: 0 0 4px 0;">Corporate HQ Address: ${companyMeta.address}</p>
              <p style="margin: 0 0 4px 0;">Official Telephone: ${companyMeta.phone}</p>
              <p style="margin: 0 0 4px 0;">Direct Email: <a href="mailto:${companyMeta.email}" style="color: #e31e24; text-decoration: none; font-weight: 600;">${companyMeta.email}</a></p>
              <p style="margin: 0;">Official Website: <a href="${companyMeta.website}" target="_blank" style="color: #e31e24; text-decoration: none; font-weight: 600;">${companyMeta.website}</a></p>
            </div>
            `
          );

          // 2. Send alert email to Admin with attachments
          const adminAppHtml = getEmailTemplate(
            `${companyMeta.name} Sourcing Alert`,
            "New Candidate Application Profile",
            `
            <h2 class="section-title">New Vacancy Application Received</h2>
            <p>Hello Admin,</p>
            <p>A new candidate has submitted an application for the <b>${selectedJobTitle}</b> position. The passport, photograph, and CV files have been processed, saved, and attached directly to this notification email.</p>
            
            ${employerCompany ? `
            <div class="employer-box" style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; margin: 20px 0; font-size: 13px;">
              <p class="employer-title" style="margin: 0 0 8px 0; font-weight: bold; color: #166534; font-size: 14px;">Applied Job / Employer Details</p>
              <p class="employer-text" style="margin: 0 0 4px 0; color: #1e293b;"><b>Employer / Hiring Company:</b> ${employerCompany}</p>
              <p class="employer-text" style="margin: 0 0 4px 0; color: #1e293b;"><b>Job Location:</b> ${jobLocation || "As specified"}</p>
              <p class="employer-text" style="margin: 0; color: #1e293b;"><b>Salary:</b> ${jobSalary || "As per demand specifications"}</p>
            </div>
            ` : ""}
 
            <p><b>Candidate Profile Summary:</b></p>
            <table class="info-table">
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Job Code / Position</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;"><b>${selectedJobTitle}</b></td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Full Name</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${fullName}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Email Address</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${email}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Phone Number</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${phone}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Passport No.</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${passportNo || "Not Specified"}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Date of Birth</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${dateOfBirth || "Not Specified"}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Permanent Address</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${permanentAddress || "Not Specified"}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Temporary Address</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${temporaryAddress || "Not Specified"}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0;">Submitted At</th><td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${new Date().toLocaleString()}</td></tr>
            </table>
            
            <p><b>Academic Credentials / Qualifications:</b></p>
            <p style="background: #f8fafc; padding: 12px; border-radius: 6px; font-size: 14px; margin-bottom: 16px; border: 1px solid #e2e8f0;" class="message-box">
              ${academicQualification || "Not Specified"}
            </p>
            
            <p><b>Experience Details / Custom Message:</b></p>
            <p style="background: #f8fafc; padding: 12px; border-radius: 6px; font-size: 14px; border: 1px solid #e2e8f0;" class="message-box">
              ${experience || "Not Specified"}
            </p>
            
            <p>Please find the uploaded files (Passport, Photo, CV) attached to this email.</p>
 
            <div class="signature-box" style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 12px; color: #64748b; line-height: 1.6;">
              <p class="signature-title" style="margin: 0 0 4px 0; font-weight: bold; color: #0f172a;">${companyMeta.name}</p>
              <p style="margin: 0 0 4px 0;">Government License No: ${companyMeta.license}</p>
              <p style="margin: 0;">HQ Address: ${companyMeta.address}</p>
            </div>
            `
          );

          const emailAttachments = [];
          if (photoBase64) {
            const cleanBase64 = photoBase64.replace(/^data:[a-zA-Z0-9-+\/]+;base64,/, "");
            emailAttachments.push({
              filename: photoName || "candidate_photo.jpg",
              content: Buffer.from(cleanBase64, "base64")
            });
          }
          if (passportBase64) {
            const cleanBase64 = passportBase64.replace(/^data:[a-zA-Z0-9-+\/]+;base64,/, "");
            emailAttachments.push({
              filename: passportName || "passport_copy.pdf",
              content: Buffer.from(cleanBase64, "base64")
            });
          }
          if (cvBase64) {
            const cleanBase64 = cvBase64.replace(/^data:[a-zA-Z0-9-+\/]+;base64,/, "");
            emailAttachments.push({
              filename: cvName || "resume_cv.pdf",
              content: Buffer.from(cleanBase64, "base64")
            });
          }

          // Fire SMTP tasks asynchronously in background so client receives response instantly
          transporter.sendMail({
            from: `"${companyMeta.name}" <${configStore.smtpUser}>`,
            to: email,
            replyTo: configStore.adminEmail,
            subject: `Thank you for submitting your application for ${selectedJobTitle} - ${companyMeta.name}`,
            html: candidateHtml
          }).then(() => {
            console.log(`[SMTP] Dispatched application confirmation to candidate ${email}`);
          }).catch(err => {
            console.error(`[SMTP] Failed to send candidate confirmation email to ${email}:`, err);
          });

          transporter.sendMail({
            from: `"${companyMeta.name} Sourcing" <${configStore.smtpUser}>`,
            to: configStore.adminEmail,
            subject: `[New Candidate]: ${fullName} applied for ${selectedJobTitle}`,
            html: adminAppHtml,
            attachments: emailAttachments
          }).then(() => {
            console.log(`[SMTP] Dispatched admin recruitment notification for ${fullName}`);
          }).catch(err => {
            console.error(`[SMTP] Failed to send admin recruitment notification for ${fullName}:`, err);
          });
        }
      } catch (smtpErr: any) {
        console.error("Failed to setup SMTP transporter or dispatch emails in background:", smtpErr);
      }

      return res.json({ 
        success: true, 
        message: "Your comprehensive recruitment application has been stored securely and dispatched via email successfully.",
        record 
      });
    } catch (error: any) {
      console.error("Error processing candidate application:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: GET /api/admin/applications - Retrieve all submitted job applications
  app.get("/api/admin/applications", requireAdmin, (req, res) => {
    try {
      const list = db.getApplications();
      return res.json({ success: true, applications: obfuscatePathsInObject(list) });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: DELETE /api/admin/applications/:id - Erase a job application
  app.delete("/api/admin/applications/:id", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const apps = db.getApplications();
      const targetApp = apps.find(a => a.id === id);
      
      if (targetApp) {
        // Delete related files
        const fileFields = [targetApp.photoUrl, targetApp.passportUrl, targetApp.cvUrl];
        fileFields.forEach(fileUrl => {
          if (fileUrl) {
            deleteLocalFile(fileUrl);
            deleteUploadedFileFromFirebase(fileUrl).catch(() => {});
          }
        });
      }

      const success = db.deleteApplication(id);
      if (success) {
        return res.json({ success: true, message: "Job application profile and related files erased." });
      }
      return res.status(404).json({ success: false, error: "Application profile not found." });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // PUBLIC: Subscribe to career notifications with rate limit spam protection
  app.post("/api/subscribe", subscribeLimiter, (req, res) => {
    try {
      const { email } = req.body;
      if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ success: false, error: "Please enter a valid email address." });
      }

      const cleanEmail = email.trim();

      // Check for duplicate subscriber first
      const existingList = db.getSubscribers();
      const existingSub = existingList.find(s => s.email.toLowerCase() === cleanEmail.toLowerCase());
      if (existingSub) {
        if (existingSub.status === "banned") {
          return res.status(403).json({ 
            success: false, 
            error: "This email address is currently banned/suspended from subscribing." 
          });
        }
        return res.json({
          success: false,
          alreadySubscribed: true,
          error: "This email is already subscribed to the alert system."
        });
      }

      const sub = db.saveSubscriber(cleanEmail);
      if (!sub) {
        return res.status(403).json({ 
          success: false, 
          error: "This email address is currently banned/suspended from subscribing." 
        });
      }

      const companyMeta = getCompanyMetaHelper();
      const host = req.get("host") || "localhost:3000";
      const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
      const unsubscribeLink = `${protocol}://${host}/?unsubscribeEmail=${encodeURIComponent(cleanEmail)}`;

      // Send welcoming subscriber confirmation email
      sendEmailToSubscriber(
        cleanEmail, 
        `Subscription Confirmed - ${companyMeta.name} Alerts`,
        `
        <h2 class="section-title">Career Notifications Active</h2>
        <p>Hello,</p>
        <p>Thank you for subscribing to career notifications at <b>${companyMeta.name}</b>.</p>
        <p>Your subscription is now active. You will receive automated email alerts whenever we list new job opportunities and global recruitment demands matching our hiring networks.</p>
        
        <div class="button-container" style="text-align: center; margin: 30px 0;">
          <a href="${unsubscribeLink}" class="button" style="background-color: #e31e24; color: #ffffff !important; padding: 12px 24px; text-decoration: none; font-weight: 600; border-radius: 6px; display: inline-block; font-size: 14px; box-shadow: 0 2px 4px rgba(227, 30, 36, 0.2);">Unsubscribe Alerts</a>
        </div>

        <p>Best regards,<br><b>The Recruitment & Sourcing Desk</b><br>${companyMeta.name}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
        <p style="font-size: 11px; color: #64748b; text-align: center;">You received this email because you subscribed on our official portal. To unsubscribe, click the button above or reply to this email.</p>
        `,
        unsubscribeLink
      );

      return res.json({ 
        success: true, 
        message: "You have successfully subscribed to active career alerts! A confirmation email has been dispatched." 
      });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // PUBLIC: Unsubscribe from career notifications
  app.post("/api/unsubscribe", (req, res) => {
    try {
      const { email } = req.body;
      if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ success: false, error: "Please enter a valid email address." });
      }

      const cleanEmail = email.trim();
      const list = db.getSubscribers();
      const sub = list.find(s => s.email.toLowerCase() === cleanEmail.toLowerCase());

      if (!sub) {
        return res.status(404).json({ success: false, error: "This email address is not currently registered in our subscriber database." });
      }

      if (sub.status === "banned") {
        return res.status(403).json({ success: false, error: "This email address is currently suspended and cannot be altered." });
      }

      const success = db.deleteSubscriber(sub.id);
      if (success) {
        const companyMeta = getCompanyMetaHelper();
        // Send unsubscribe confirmation notice
        sendEmailToSubscriber(
          cleanEmail,
          `Subscription Cancelled - ${companyMeta.name} Alerts`,
          `
          <h2 class="section-title">Subscription Cancelled</h2>
          <p>Hello,</p>
          <p>This email confirms that you have been unsubscribed from career notifications and job alerts at <b>${companyMeta.name}</b>.</p>
          <p>All your details have been permanently and completely deleted from our alert system. You will no longer receive any emails from us.</p>
          <p>If this was a mistake, you can always subscribe again anytime on our official website.</p>
          <br>
          <p>Best regards,<br><b>The Recruitment & Sourcing Desk</b><br>${companyMeta.name}</p>
          `
        );

        return res.json({ success: true, message: "You have been completely unsubscribed from our system. A confirmation email has been sent." });
      }

      return res.status(500).json({ success: false, error: "Failed to delete subscription." });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: GET /api/admin/subscribers - Retrieve subscribers list
  app.get("/api/admin/subscribers", requireAdmin, (req, res) => {
    try {
      const list = db.getSubscribers();
      return res.json({ success: true, subscribers: list });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: POST /api/admin/subscribers/:id/ban - Ban subscriber & notify via email
  app.post("/api/admin/subscribers/:id/ban", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { banReason } = req.body;
      const list = db.getSubscribers();
      const sub = list.find(s => s.id === id);
      if (!sub) {
        return res.status(404).json({ success: false, error: "Subscriber not found." });
      }

      const success = db.updateSubscriber(id, { status: "banned" });
      if (success) {
        const companyMeta = getCompanyMetaHelper();
        // Send ban email notice
        sendEmailToSubscriber(
          sub.email,
          `Subscription Suspended - ${companyMeta.name}`,
          `
          <h2 class="section-title">Subscription Status Notice</h2>
          <p>Hello,</p>
          <p>Please be advised that your email subscription to career alerts from <b>${companyMeta.name}</b> has been suspended/banned by the portal administrator.</p>
          ${banReason ? `<p><b>Reason for suspension:</b> ${banReason}</p>` : ""}
          <p>You will no longer receive career vacancy alerts or notifications from our system.</p>
          <p>If you believe this is in error or wish to appeal this action, please reply directly to this notice.</p>
          <p>Sincerely,<br><b>Administrative Office</b><br>${companyMeta.name}</p>
          `
        );
        return res.json({ success: true, message: `Subscriber ${sub.email} has been banned, and a notification email has been sent.` });
      }
      return res.status(400).json({ success: false, error: "Failed to update subscriber." });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: POST /api/admin/subscribers/:id/unban - Unban subscriber
  app.post("/api/admin/subscribers/:id/unban", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const list = db.getSubscribers();
      const sub = list.find(s => s.id === id);
      if (!sub) {
        return res.status(404).json({ success: false, error: "Subscriber not found." });
      }

      const success = db.updateSubscriber(id, { status: "active" });
      if (success) {
        const companyMeta = getCompanyMetaHelper();
        sendEmailToSubscriber(
          sub.email,
          `Subscription Restored - ${companyMeta.name}`,
          `
          <h2 class="section-title">Subscription Status Restored</h2>
          <p>Hello,</p>
          <p>We are pleased to inform you that your email subscription to career alerts from <b>${companyMeta.name}</b> has been successfully restored.</p>
          <p>You will now receive automated alerts whenever new vacancies or global demands are listed.</p>
          <p>Best regards,<br><b>The Support Team</b><br>${companyMeta.name}</p>
          `
        );
        return res.json({ success: true, message: `Subscriber ${sub.email} has been restored to active status.` });
      }
      return res.status(400).json({ success: false, error: "Failed to restore subscriber status." });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: DELETE /api/admin/subscribers/:id - Delete subscriber & notify via email
  app.delete("/api/admin/subscribers/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const list = db.getSubscribers();
      const sub = list.find(s => s.id === id);
      if (!sub) {
        return res.status(404).json({ success: false, error: "Subscriber not found." });
      }

      const success = db.deleteSubscriber(id);
      if (success) {
        const companyMeta = getCompanyMetaHelper();
        // Send deletion email notice
        sendEmailToSubscriber(
          sub.email,
          `Subscription Cancelled - ${companyMeta.name}`,
          `
          <h2 class="section-title">Subscription Cancelled Successfully</h2>
          <p>Hello,</p>
          <p>Your subscription to career alerts from <b>${companyMeta.name}</b> has been successfully deleted/removed from our database by administrative request.</p>
          <p>You have been unsubscribed and will no longer receive any notifications or alerts from this system.</p>
          <p>Thank you for your interest in our portal.</p>
          <p>Best regards,<br><b>Portal Administration</b><br>${companyMeta.name}</p>
          `
        );
        return res.json({ success: true, message: `Subscriber ${sub.email} has been deleted, and a cancellation email has been sent.` });
      }
      return res.status(400).json({ success: false, error: "Failed to delete subscriber." });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: GET /api/admin/messages - Retrieve contact form inquiries
  app.get("/api/admin/messages", requireAdmin, (req, res) => {
    try {
      const list = db.getContactMessages();
      return res.json({ success: true, messages: list });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: DELETE /api/admin/messages/:id - Remove a contact inquiry
  app.delete("/api/admin/messages/:id", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const success = db.deleteContactMessage(id);
      if (success) {
        return res.json({ success: true, message: "Contact message log removed from database." });
      }
      return res.status(404).json({ success: false, error: "Message log not found." });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // ADMIN: POST /api/admin/messages/:id/reply - Reply to a contact inquiry via email
  app.post("/api/admin/messages/:id/reply", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { replyMessage } = req.body;
      
      if (!replyMessage || !replyMessage.trim()) {
        return res.status(400).json({ success: false, error: "Reply message content cannot be empty." });
      }

      const msgs = db.getContactMessages();
      const targetMsg = msgs.find(m => m.id === id);
      if (!targetMsg) {
        return res.status(404).json({ success: false, error: "Original contact message not found." });
      }

      reloadAdminConfig();

      if (configStore.smtpUser && configStore.smtpPass) {
        const transporter = createSmtpTransporter();

        const replyHtml = getEmailTemplate(
          "Asia Link Services Support",
          "Official Message Reply",
          `
          <h2 class="section-title">Reply to Your Inquiry</h2>
          <p>Dear ${targetMsg.name},</p>
          <p>Thank you for contacting Asia Link Services. Our administration team has reviewed your message and compiled the official response below:</p>
          
          <div class="reply-box" style="background-color: #eff6ff; border-left: 4px solid #2563eb; padding: 20px; border-radius: 8px; font-size: 15px; color: #1e3a8a; line-height: 1.6; margin: 24px 0;">
            ${replyMessage.trim().replace(/\n/g, '<br>')}
          </div>
          
          <p>If you have any further questions or require additional support, please do not hesitate to contact us by replying directly to this email or calling our help desk.</p>
          
          <p>Warm regards,<br><b>Asia Link Support Operations Team</b><br>Asia Link Services</p>
          
          <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
            <p style="font-size: 11px; color: #94a3b8; text-transform: uppercase; font-weight: bold; letter-spacing: 0.05em; margin-bottom: 8px;">Original Inquiry Details:</p>
            <table class="info-table" style="font-size: 12px; margin: 0 0 12px 0;">
              <tr><th style="background-color: #f8fafc; color: #64748b; text-align: left; padding: 6px; border-bottom: 1px solid #e2e8f0; width: 25%; font-size: 11px;">Subject</th><td style="padding: 6px; border-bottom: 1px solid #e2e8f0;">${targetMsg.subject}</td></tr>
              <tr><th style="background-color: #f8fafc; color: #64748b; text-align: left; padding: 6px; border-bottom: 1px solid #e2e8f0; width: 25%; font-size: 11px;">Date Submitted</th><td style="padding: 6px; border-bottom: 1px solid #e2e8f0;">${new Date(targetMsg.submittedAt).toLocaleString()}</td></tr>
            </table>
            <div style="font-size: 12px; color: #64748b; font-style: italic; background-color: #f8fafc; padding: 12px; border-radius: 4px; border-left: 2px solid #cbd5e1;">
              "${targetMsg.message}"
            </div>
          </div>
          `
        );

        const mailOptions = {
          from: `"Asia Link Support" <${configStore.smtpUser}>`,
          to: targetMsg.email,
          replyTo: configStore.adminEmail,
          subject: `Re: ${targetMsg.subject}`,
          html: replyHtml
        };

        await transporter.sendMail(mailOptions);
        
        // Update database record to log the reply
        db.updateContactMessage(id, {
          replyText: replyMessage.trim(),
          repliedAt: new Date().toISOString()
        });

        return res.json({ 
          success: true, 
          message: "Reply sent successfully via Gmail SMTP and logged in the database.",
          record: { ...targetMsg, replyText: replyMessage.trim(), repliedAt: new Date().toISOString() }
        });
      } else {
        // Log in the database as local draft simulation if SMTP is not active
        db.updateContactMessage(id, {
          replyText: replyMessage.trim(),
          repliedAt: new Date().toISOString()
        });

        return res.json({ 
          success: true, 
          message: "Reply stored locally in database log. Note: configure SMTP credentials in Admin Panel to deliver actual emails.",
          record: { ...targetMsg, replyText: replyMessage.trim(), repliedAt: new Date().toISOString() }
        });
      }
    } catch (error: any) {
      console.error("Error sending admin message reply via SMTP:", error);
      return res.status(500).json({ success: false, error: `Failed to dispatch reply via SMTP: ${error.message}` });
    }
  });

  // --- SYSTEM MAINTENANCE: BACKUP, RESTORE, AND FACTORY RESET ---

  // GET /api/admin/maintenance/backup - Package the persistent directory and db files into a downloadable ZIP file
  app.get("/api/admin/maintenance/backup", requireAdmin, async (req, res) => {
    try {
      const password = (req.headers["x-admin-password"] as string) || (req.query.password as string);
      if (!password) {
        return res.status(400).json({ success: false, error: "Administrator password is required to export backup archive." });
      }
      if (!verifyPassword(password, configStore.adminPassword)) {
        return res.status(401).json({ success: false, error: "Incorrect administrator password." });
      }

      if (getFirebaseConnectionStatus()) {
        console.log("[BACKUP ENGINE] Firebase connected. Pulling latest data from Firestore before creating backup...");
        try {
          await syncFirebaseWithLocal();
        } catch (syncErr: any) {
          console.warn("[BACKUP ENGINE] Warning: Firebase synchronization before backup failed:", syncErr.message);
        }
      }

      const zip = new AdmZip();

      // Add database and configs from root db directory under "db/"
      const rootDbDir = path.join(process.cwd(), "db");
      if (fs.existsSync(rootDbDir)) {
        zip.addLocalFolder(rootDbDir, "db");
      }

      // Add all uploaded and static assets recursively under "src/images"
      if (fs.existsSync(uploadsDir)) {
        zip.addLocalFolder(uploadsDir, "src/images");
      }

      // Add Company Profile PDF, company logo, and hero background images from public directory if they exist
      if (fs.existsSync(publicDir)) {
        fs.readdirSync(publicDir).forEach(file => {
          if (file === "Asia Link Services Company Profile.pdf" || file.startsWith("hero_background.") || file.startsWith("company_logo") || file === "favicon.png") {
            zip.addLocalFile(path.join(publicDir, file), "public");
          }
        });
      }

      const zipBuffer = zip.toBuffer();

      const filename = `asialink_backup_${new Date().toISOString().split("T")[0]}.zip`;
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Length", zipBuffer.length);
      return res.send(zipBuffer);
    } catch (err: any) {
      console.error("[BACKUP ENGINE] Error generating system backup zip:", err);
      return res.status(500).json({ success: false, error: `Backup failed: ${err.message}` });
    }
  });

  // POST /api/admin/maintenance/restore - Upload and extract a backup ZIP to restore all system data
  app.post("/api/admin/maintenance/restore", requireAdmin, async (req, res) => {
    try {
      const { base64, password } = req.body;
      const finalPassword = password || (req.headers["x-admin-password"] as string);
      if (!finalPassword) {
        return res.status(400).json({ success: false, error: "Administrator password is required to import backup zip." });
      }
      if (!verifyPassword(finalPassword, configStore.adminPassword)) {
        return res.status(401).json({ success: false, error: "Incorrect administrator password." });
      }

      if (!base64) {
        return res.status(400).json({ success: false, error: "Missing uploaded ZIP backup payload." });
      }

      // Strip potential mime-type prefixes
      const cleanBase64 = base64.replace(/^data:application\/zip;base64,/, "")
                                .replace(/^data:application\/x-zip-compressed;base64,/, "")
                                .replace(/^data:octet-stream;base64,/, "");
      
      const buffer = Buffer.from(cleanBase64, "base64");
      
      // Load ZIP stream in memory (this will throw if ZIP is corrupt/invalid)
      const zip = new AdmZip(buffer);

      const restoreActivePath = path.join(dataDir, ".restore_active");
      fs.writeFileSync(restoreActivePath, Date.now().toString(), "utf-8");
      console.log(`[RESTORE ENGINE] Created active restore lock: ${restoreActivePath}`);

      // Recursive folder clean helper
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

      // Safely empty current root db files (JSON files)
      const rootDbDir = path.join(process.cwd(), "db");
      if (fs.existsSync(rootDbDir)) {
        fs.readdirSync(rootDbDir).forEach(file => {
          if (file.endsWith(".json")) {
            try { fs.unlinkSync(path.join(rootDbDir, file)); } catch (e) {}
          }
        });
      }

      // Safely delete PDF and hero background files from publicDir and dist during restore
      const targetResetDirs = [publicDir, path.join(process.cwd(), "dist")];
      targetResetDirs.forEach(dir => {
        if (fs.existsSync(dir)) {
          try {
            fs.readdirSync(dir).forEach(file => {
              if (file === "Asia Link Services Company Profile.pdf" || file.startsWith("hero_background.") || file.startsWith("favicon.") || file.startsWith("company_logo")) {
                try { fs.unlinkSync(path.join(dir, file)); } catch (e) {}
              }
            });
          } catch (e) {}
        }
      });

      // Clear dynamic uploads directories inside src/images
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

      // Extract ZIP entries manually using a highly resilient mapping approach
      const entries = zip.getEntries();
      const distAssetsDir = path.join(process.cwd(), "dist", "src", "images");
      const distDirExists = fs.existsSync(path.join(process.cwd(), "dist"));

      for (const entry of entries) {
        if (entry.isDirectory) continue;

        const entryName = entry.entryName;
        const normalizedPath = entryName.replace(/\\/g, "/");
        const fileData = entry.getData();

        let targetPath = "";
        let distTargetPath = "";
        let isDbOrConfig = false;

        // 1. Identify the special files first (PDF and hero background) to ensure they always go to the public folder
        if (normalizedPath.endsWith("Asia Link Services Company Profile.pdf") || normalizedPath.includes("hero_background.") || normalizedPath.includes("company_logo") || normalizedPath.endsWith("favicon.png")) {
          const fileName = path.basename(normalizedPath);
          targetPath = path.join(publicDir, fileName);
          if (distDirExists) {
            distTargetPath = path.join(process.cwd(), "dist", fileName);
          }
        }
        // 2. Identify DB or config files
        else if (normalizedPath.startsWith("db/") || normalizedPath.includes("/db/")) {
          const fileName = path.basename(normalizedPath);
          targetPath = path.join(dataDir, fileName);
          isDbOrConfig = true;
        } else if (normalizedPath.endsWith(".json") && (
          normalizedPath.includes("cms_data") || 
          normalizedPath.includes("applications") || 
          normalizedPath.includes("contact_messages") || 
          normalizedPath.includes("demands") || 
          normalizedPath.includes("notices") || 
          normalizedPath.includes("team") || 
          normalizedPath.includes("partners") || 
          normalizedPath.includes("gallery") ||
          normalizedPath.includes("admin_config") ||
          normalizedPath.includes("subscribers") ||
          normalizedPath.includes("branches")
        )) {
          const fileName = path.basename(normalizedPath);
          targetPath = path.join(dataDir, fileName);
          isDbOrConfig = true;
        }
        // 2. Identify assets starting with src/images/ or src/assets/
        else if (normalizedPath.startsWith("src/images/") || normalizedPath.includes("/src/images/") || normalizedPath.startsWith("src/assets/") || normalizedPath.includes("/src/assets/")) {
          let relPath = "";
          if (normalizedPath.includes("src/images/")) {
            const index = normalizedPath.indexOf("src/images/");
            relPath = normalizedPath.substring(index + "src/images/".length);
          } else {
            const index = normalizedPath.indexOf("src/assets/");
            relPath = normalizedPath.substring(index + "src/assets/".length);
          }
          // Adapt old category names to new category names
          const parts = relPath.split("/");
          if (parts.length > 0) {
            if (parts[0] === "demand") parts[0] = "demands";
            else if (parts[0] === "notice") parts[0] = "notices";
            else if (parts[0] === "partnerlogo" || parts[0] === "partner") parts[0] = "partners";
            else if (parts[0] === "chairman" || parts[0] === "images") parts[0] = "ourteam";
          }
          const adaptedRelPath = parts.join("/");
          targetPath = path.join(uploadsDir, adaptedRelPath);
          if (distDirExists) {
            distTargetPath = path.join(distAssetsDir, adaptedRelPath);
          }
        }
        // 3. Identify assets starting with uploads/
        else if (normalizedPath.startsWith("uploads/") || normalizedPath.includes("/uploads/")) {
          const index = normalizedPath.indexOf("uploads/");
          const relPath = normalizedPath.substring(index + "uploads/".length);
          // Adapt old category names to new category names
          const parts = relPath.split("/");
          if (parts.length > 0) {
            if (parts[0] === "demand") parts[0] = "demands";
            else if (parts[0] === "notice") parts[0] = "notices";
            else if (parts[0] === "partnerlogo" || parts[0] === "partner") parts[0] = "partners";
            else if (parts[0] === "chairman" || parts[0] === "images") parts[0] = "ourteam";
          }
          const adaptedRelPath = parts.join("/");
          targetPath = path.join(uploadsDir, adaptedRelPath);
          if (distDirExists) {
            distTargetPath = path.join(distAssetsDir, adaptedRelPath);
          }
        }
        // 4. Fallback based on known subdirectories
        else {
          const oldNewMap: Record<string, string> = {
            demand: "demands",
            notice: "notices",
            gallery: "gallery",
            ourteam: "ourteam",
            partnerlogo: "partners",
            partner: "partners",
            branches: "branches",
            chairman: "ourteam",
            images: "ourteam"
          };
          for (const [oldDir, newDir] of Object.entries(oldNewMap)) {
            if (normalizedPath.includes(`/${oldDir}/`) || normalizedPath.startsWith(`${oldDir}/`)) {
              const index = normalizedPath.indexOf(oldDir);
              const relPath = normalizedPath.substring(index + oldDir.length + 1);
              targetPath = path.join(uploadsDir, newDir, relPath);
              if (distDirExists) {
                distTargetPath = path.join(distAssetsDir, newDir, relPath);
              }
              break;
            }
          }
        }

        // Write to determined paths
        if (targetPath) {
          const dir = path.dirname(targetPath);
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
          }
          try {
            fs.writeFileSync(targetPath, fileData);
            console.log(`[RESTORE ENGINE] Extracted: ${entryName} -> ${targetPath}`);
          } catch (err: any) {
            console.error(`[RESTORE ENGINE] Error writing file to ${targetPath}:`, err.message);
          }

          // If it's a DB file, check if it's the PDF or hero background to sync to public and dist
          if (isDbOrConfig) {
            const fileName = path.basename(targetPath);
            if (fileName === "Asia Link Services Company Profile.pdf" || fileName.startsWith("hero_background.")) {
              // Copy to public/
              const destPublic = path.join(publicDir, fileName);
              try {
                if (!fs.existsSync(publicDir)) {
                  fs.mkdirSync(publicDir, { recursive: true });
                }
                fs.writeFileSync(destPublic, fileData);
                console.log(`[RESTORE ENGINE] Synced: ${fileName} -> ${destPublic}`);
              } catch (err: any) {
                console.error(`[RESTORE ENGINE] Error syncing to public:`, err.message);
              }

              // Copy to dist/
              if (distDirExists) {
                const destDist = path.join(process.cwd(), "dist", fileName);
                try {
                  fs.writeFileSync(destDist, fileData);
                  console.log(`[RESTORE ENGINE] Synced: ${fileName} -> ${destDist}`);
                } catch (err: any) {
                  console.error(`[RESTORE ENGINE] Error syncing to dist:`, err.message);
                }
              }
            }
          }
        }

        // Write to dist assets folder as well if in production build
        if (distTargetPath) {
          const distDir = path.dirname(distTargetPath);
          if (!fs.existsSync(distDir)) {
            fs.mkdirSync(distDir, { recursive: true });
          }
          try {
            fs.writeFileSync(distTargetPath, fileData);
            console.log(`[RESTORE ENGINE] Extracted to dist: ${entryName} -> ${distTargetPath}`);
          } catch (err: any) {
            console.error(`[RESTORE ENGINE] Error writing file to ${distTargetPath}:`, err.message);
          }
        }
      }

      // Re-read configurations and databases
      reloadAdminConfig();
      await initializeDatabase({ forceUploadLocal: true });

      // Wait for Firebase upload to complete if connected
      if (getFirebaseConfig()) {
        console.log("[RESTORE ENGINE] Firebase configured. Awaiting full sync upload to Firestore...");
        try {
          // Force-wipe all remote Firestore collections first to prevent leftover documents from previous sessions merging back
          await syncFirebaseWithLocal({ forceClearFirestore: true });
          // Force-upload the exact restored local databases and files to Firestore
          await syncFirebaseWithLocal({ forceUploadLocal: true });
        } catch (syncErr: any) {
          try {
            if (fs.existsSync(restoreActivePath)) {
              fs.unlinkSync(restoreActivePath);
            }
          } catch (e) {}
          console.error("[RESTORE ENGINE] Firebase restore sync failed:", syncErr.message);
          return res.status(500).json({ success: false, error: `Restore succeeded locally, but failed to sync to Firebase: ${syncErr.message}` });
        }
      }

      try {
        if (fs.existsSync(restoreActivePath)) {
          fs.unlinkSync(restoreActivePath);
          console.log("[RESTORE ENGINE] Cleared active restore lock on success.");
        }
      } catch (e) {}

      return res.json({ 
        success: true, 
        message: "System state has been successfully restored. All databases, media assets, and SMTP credentials updated from backup package." 
      });
    } catch (err: any) {
      try {
        const restoreActivePath = path.join(dataDir, ".restore_active");
        if (fs.existsSync(restoreActivePath)) {
          fs.unlinkSync(restoreActivePath);
          console.log("[RESTORE ENGINE] Cleared active restore lock on failure.");
        }
      } catch (e) {}
      console.error("[RESTORE ENGINE] Error restoring system from zip:", err);
      return res.status(500).json({ success: false, error: `Restore failed: ${err.message}` });
    }
  });

  // POST /api/admin/maintenance/toggle - Toggle Visitor Maintenance Mode state
  app.post("/api/admin/maintenance/toggle", requireAdmin, (req, res) => {
    try {
      const { enabled } = req.body;
      if (typeof enabled !== "boolean") {
        return res.status(400).json({ success: false, error: "Invalid boolean value for enabled." });
      }

      const parsed = db.getAdminConfig() || {};
      parsed.maintenanceMode = enabled;
      db.saveAdminConfig(parsed);
      reloadAdminConfig();

      return res.json({ success: true, maintenanceMode: configStore.maintenanceMode });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/maintenance/reset - Completely factory reset the server persistent directory
  app.post("/api/admin/maintenance/reset", requireAdmin, async (req, res) => {
    try {
      const { password } = req.body;
      const finalPassword = password || (req.headers["x-admin-password"] as string);
      if (!finalPassword) {
        return res.status(400).json({ success: false, error: "Administrator password is required for Emergency System Wipe." });
      }
      if (!verifyPassword(finalPassword, configStore.adminPassword)) {
        return res.status(401).json({ success: false, error: "Incorrect administrator password." });
      }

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

        // Wipe out db files (all .json files except admin_config.json) in root db
        const rootDbDir = process.env.DATA_DIR || path.join(process.cwd(), "db");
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

        // Wipe out Company Profile PDF, hero background, and favicon files from public directory and dist to prevent accumulation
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

        // Wipe favicon and Company Profile PDF from Firebase Firestore if connected
        deleteUploadedFileFromFirebase("/favicon.png").catch(() => {});
        deleteUploadedFileFromFirebase("/favicon.ico").catch(() => {});
        deleteUploadedFileFromFirebase("/company_logo.png").catch(() => {});
        deleteUploadedFileFromFirebase("/Asia Link Services Company Profile.pdf").catch(() => {});

        // Clear dynamic uploads directories inside src/images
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

        // Reinitialize databases to create seeded empty databases (which includes seeding cms_data.json from default)
        await initializeDatabase({ forceClearFirestore: true, keepDatabaseEmpty: true });

        // Wait for Firebase wipe & seed to complete if connected
        if (getFirebaseConfig()) {
          console.log("[MAINTENANCE ENGINE] Firebase configured. Awaiting full sync reset on Firestore...");
          try {
            // Force-wipe all remote Firestore collections first to get a completely clean database
            await syncFirebaseWithLocal({ forceClearFirestore: true });
            // Force-upload the seeded local data (and the preserved admin credentials) to Firestore
            await syncFirebaseWithLocal({ forceUploadLocal: true });
          } catch (syncErr: any) {
            console.error("[MAINTENANCE ENGINE] Firebase reset sync failed:", syncErr.message);
            return res.status(500).json({ success: false, error: `Local factory reset completed, but failed to wipe Firestore: ${syncErr.message}` });
          }
        }

        // We explicitly PRESERVE the configured admin credentials and SMTP server settings.
        // Do not reset configStore properties, and do not clear active sessions.

        return res.json({ 
          success: true, 
          message: "Factory reset complete. All databases, uploads, and CMS assets have been permanently wiped, while preserving your administrator login credentials and SMTP configuration." 
        });
      } finally {
        setWipingActive(false);
      }
    } catch (err: any) {
      console.error("[MAINTENANCE ENGINE] Factory reset failed:", err);
      return res.status(500).json({ success: false, error: `Factory reset failed: ${err.message}` });
    }
  });

  // POST /api/upload-pdf
  app.post("/api/upload-pdf", requireAdmin, (req, res) => {
    try {
      const { base64 } = req.body;
      if (!base64) {
        return res.status(400).json({ success: false, error: "Missing file base64 content" });
      }

      // Extract pure base64 database stream
      const cleanBase64 = base64.replace(/^data:application\/pdf;base64,/, "");
      const buffer = Buffer.from(cleanBase64, "base64");

      const pdfFilename = "Asia Link Services Company Profile.pdf";

      // Save to public folder
      if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
      }
      const targetPublicPath = path.join(publicDir, pdfFilename);
      fs.writeFileSync(targetPublicPath, buffer);

      // Copier to dist folder if in production state (legacy support)
      const targetDistPath = path.join(process.cwd(), "dist", pdfFilename);
      if (fs.existsSync(path.join(process.cwd(), "dist"))) {
        fs.writeFileSync(targetDistPath, buffer);
      }

      // Sync file to Firebase Firestore
      saveUploadedFileToFirebase(`/Asia Link Services Company Profile.pdf`, base64).catch(err => {
        console.error("[UPLOAD SYNC] Failed to sync PDF to Firebase:", err.message);
      });

      return res.json({ 
        success: true, 
        message: "Company Profile PDF updated on disk successfully.",
        path: getAttachmentUrl(`/${pdfFilename}`)
      });
    } catch (error: any) {
      console.error("Error writing PDF:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // POST /api/upload-herobg - Upload hero background image directly to public directory
  app.post("/api/upload-herobg", requireAdmin, (req, res) => {
    try {
      const { base64, filename } = req.body;
      if (!base64 || !filename) {
        return res.status(400).json({ success: false, error: "Missing metadata (base64/filename)" });
      }

      const matches = base64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer: Buffer;
      let extension = "jpg";
      
      if (matches && matches.length === 3) {
        buffer = Buffer.from(matches[2], "base64");
        const mime = matches[1];
        if (mime.includes("png")) extension = "png";
        else if (mime.includes("webp")) extension = "webp";
        else if (mime.includes("gif")) extension = "gif";
      } else {
        const cleanBase64 = base64.replace(/^data:image\/[a-zA-Z]+;base64,/, "");
        buffer = Buffer.from(cleanBase64, "base64");
        const extMatch = filename.match(/\.([a-zA-Z0-9]+)$/);
        if (extMatch) {
          extension = extMatch[1].toLowerCase();
        }
      }

      const bgFilename = `hero_background.${extension}`;

      // Delete any previous hero_background.* files in publicDir, and dist to prevent accumulation
      const targetDirs = [publicDir, path.join(process.cwd(), "dist")];
      targetDirs.forEach(dir => {
        if (fs.existsSync(dir)) {
          try {
            fs.readdirSync(dir).forEach(file => {
              if (file.startsWith("hero_background.")) {
                try {
                  fs.unlinkSync(path.join(dir, file));
                  // console.log(`[FILE CLEANUP] Automatically deleted previous background image file: ${path.join(dir, file)}`);
                } catch (err) {
                  console.error(`[FILE CLEANUP] Failed to delete file ${file}:`, err);
                }
              }
            });
          } catch (e) {}
        }
      });

      // Save to public folder
      if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
      }
      const targetPublicPath = path.join(publicDir, bgFilename);
      fs.writeFileSync(targetPublicPath, buffer);

      // Copy to dist folder if in production state (legacy support)
      const targetDistPath = path.join(process.cwd(), "dist", bgFilename);
      if (fs.existsSync(path.join(process.cwd(), "dist"))) {
        fs.writeFileSync(targetDistPath, buffer);
      }

      // Sync and clean up background files in Firebase Firestore
      const extensions = ["jpg", "png", "webp", "gif"];
      extensions.forEach(ext => {
        if (ext !== extension) {
          deleteUploadedFileFromFirebase(`/hero_background.${ext}`).catch(() => {});
        }
      });
      saveUploadedFileToFirebase(`/${bgFilename}`, base64).catch(err => {
        console.error("[UPLOAD SYNC] Failed to sync hero bg to Firebase:", err.message);
      });

      return res.json({ 
        success: true, 
        message: "Hero background image updated on disk successfully. Previous background files were deleted.",
        path: `/${bgFilename}?t=${Date.now()}`
      });
    } catch (error: any) {
      console.error("Error writing hero background image:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // POST /api/upload-logo - Upload company logo (MUST be PNG) and delete previous logo
  app.post("/api/upload-logo", requireAdmin, async (req, res) => {
    try {
      const { base64, filename, previousPath } = req.body;
      if (!base64 || !filename) {
        return res.status(400).json({ success: false, error: "Missing metadata (base64/filename)" });
      }

      // If this is a remove/delete request
      if (filename === "remove.png" || base64 === "data:image/png;base64," || !base64.split(",")[1]) {
        if (previousPath && typeof previousPath === "string") {
          deleteLocalFile(previousPath);
        }
        
        // Also delete favicon from public and dist folders, and Firebase
        deleteLocalFile("/favicon.png");

        return res.json({ 
          success: true, 
          message: "Logo removed successfully." 
        });
      }

      // Check if it is a PNG file
      const matches = base64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let isPng = false;
      let buffer: Buffer;

      if (matches && matches.length === 3) {
        const mime = matches[1];
        if (mime.includes("png")) {
          isPng = true;
        }
        buffer = Buffer.from(matches[2], "base64");
      } else {
        const cleanBase64 = base64.replace(/^data:image\/[a-zA-Z]+;base64,/, "");
        buffer = Buffer.from(cleanBase64, "base64");
        const extMatch = filename.match(/\.([a-zA-Z0-9]+)$/);
        if (extMatch && extMatch[1].toLowerCase() === "png") {
          isPng = true;
        }
      }

      if (!isPng) {
        return res.status(400).json({ success: false, error: "Only PNG files are allowed for company logo." });
      }

      // Safe filename (fixed name to avoid duplicate/leftover files)
      const logoFilename = "company_logo.png";
      
      // Ensure public directory exists and write company logo solely to public
      const publicLogoPath = path.join(publicDir, logoFilename);
      if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

      fs.writeFileSync(publicLogoPath, buffer);

      // Clean up leftover files from src/images if present
      try {
        const srcImagesLogo = path.join(uploadsDir, logoFilename);
        if (fs.existsSync(srcImagesLogo)) fs.unlinkSync(srcImagesLogo);
        const srcImagesFavicon = path.join(uploadsDir, "favicon.png");
        if (fs.existsSync(srcImagesFavicon)) fs.unlinkSync(srcImagesFavicon);
      } catch (e) {}

      // Also copy to dist if in production build
      const distDir = path.join(process.cwd(), "dist");
      if (fs.existsSync(distDir)) {
        const distPublicLogo = path.join(distDir, logoFilename);
        fs.writeFileSync(distPublicLogo, buffer);

        try {
          const distSrcImagesLogo = path.join(distDir, "src", "images", logoFilename);
          if (fs.existsSync(distSrcImagesLogo)) fs.unlinkSync(distSrcImagesLogo);
          const distSrcImagesFavicon = path.join(distDir, "src", "images", "favicon.png");
          if (fs.existsSync(distSrcImagesFavicon)) fs.unlinkSync(distSrcImagesFavicon);
        } catch (e) {}
      }

      // Clean up any older/leftover timestamped logo files from public folder & Firestore
      try {
        if (fs.existsSync(publicDir)) {
          const files = fs.readdirSync(publicDir);
          for (const file of files) {
            if (file.startsWith("company_logo_") && file !== logoFilename) {
              const fullPath = path.join(publicDir, file);
              fs.unlinkSync(fullPath);
              deleteUploadedFileFromFirebase(`/${file}`).catch(() => {});
            }
          }
        }
      } catch (cleanupErr: any) {
        console.error("[UPLOAD SYSTEM] Warning: Failed to clean up old timestamped logo files:", cleanupErr.message);
      }

      // Overwrite favicon.png in public folder with the new logo buffer
      try {
        const publicFavicon = path.join(publicDir, "favicon.png");
        fs.writeFileSync(publicFavicon, buffer);

        if (fs.existsSync(distDir)) {
          fs.writeFileSync(path.join(distDir, "favicon.png"), buffer);
        }
      } catch (fErr: any) {
        console.error(`[FAVICON SYNC] Failed to overwrite favicon.png:`, fErr.message);
      }

      // Sync new logo and favicon files to Firebase Firestore
      try {
        await saveUploadedFileToFirebase(`/${logoFilename}`, base64);
        await saveUploadedFileToFirebase(`/favicon.png`, base64);
      } catch (err: any) {
        console.error("[UPLOAD SYNC] Failed to sync logo to Firebase:", err.message);
      }

      // If previousPath is provided and is a dynamically uploaded file, delete it safely (guard against deleting company logo files)
      if (previousPath && typeof previousPath === "string") {
        const cleanPrev = (deobfuscatePath(previousPath) || previousPath).split("?")[0].trim();
        if (cleanPrev && !cleanPrev.includes("company_logo") && cleanPrev !== "/company_logo.png" && cleanPrev !== "/favicon.png") {
          deleteLocalFile(previousPath);
        }
      }

      // Sync new logo to dist if in production build
      if (fs.existsSync(path.join(process.cwd(), "dist"))) {
        try {
          fs.writeFileSync(path.join(process.cwd(), "dist", logoFilename), buffer);
        } catch (copyErr: any) {
          console.error(`[UPLOAD SYSTEM] Warning: Failed to sync logo to dist:`, copyErr.message);
        }
      }

      return res.json({ 
        success: true, 
        path: `/${logoFilename}` 
      });
    } catch (error: any) {
      console.error("Error writing company logo:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // POST /api/upload-image
  app.post("/api/upload-image", requireAdmin, async (req, res) => {
    try {
      const { base64, filename, category, previousUrl } = req.body;
      if (!base64 || !filename) {
        console.warn("[BACKEND UPLOAD] Rejected invalid upload attempt (missing base64 or filename)");
        return res.status(400).json({ success: false, error: "Missing metadata (base64/filename)" });
      }

      console.log(`[BACKEND UPLOAD] Initiating image upload: filename="${filename}", category="${category || 'default'}", size=${base64.length} chars`);

      // If a previous file URL is specified, auto-delete it immediately to clean up disk space
      if (previousUrl) {
        deleteUploadedFileFromFirebase(previousUrl).catch(() => {});
        try {
          deleteLocalFile(previousUrl);
          console.log(`[FILE CLEANUP] Automatically deleted previous attachment on change: ${previousUrl}`);
        } catch (delErr: any) {
          console.error(`[FILE CLEANUP] Failed to auto-delete previous attachment ${previousUrl}:`, delErr.message);
        }
      }

      // Parse matches, e.g. data:image/png;base64,iVBOR...
      const matches = base64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer: Buffer;
      
      if (matches && matches.length === 3) {
        buffer = Buffer.from(matches[2], "base64");
      } else {
        const cleanBase64 = base64.replace(/^data:image\/[a-zA-Z]+;base64,/, "");
        buffer = Buffer.from(cleanBase64, "base64");
      }

      // Determine folder path: map specific categories to subdirectories inside src/images
      let targetSubdir = "";
      const cat = (category || "").toLowerCase().trim();
      const isMobileApp = (cat === "apps" || cat === "mobile-apps");

      let targetFolder = "";
      let urlPrefix = "";
      let finalUrlPath = "";

      if (isMobileApp) {
        targetFolder = path.join(process.cwd(), "src", "mobile apps");
        urlPrefix = "/src/mobile apps";
      } else {
        if (cat === "demand" || cat === "demands" || cat.startsWith("demand")) {
          targetSubdir = "demands";
        } else if (cat === "gallery" || cat === "galleries" || cat.startsWith("gallery")) {
          targetSubdir = "gallery";
        } else if (cat === "notice" || cat === "notices" || cat.startsWith("notice")) {
          targetSubdir = "notices";
        } else if (cat.includes("partner")) {
          targetSubdir = "partners";
        } else if (cat.includes("branch")) {
          targetSubdir = "branches";
        } else if (
          cat === "team" ||
          cat === "images" ||
          cat === "image" ||
          cat === "ourteam" ||
          cat === "chairman" ||
          cat.includes("team") ||
          cat.includes("chairman") ||
          cat.includes("avatar") ||
          cat.includes("portrait") ||
          cat.includes("leader")
        ) {
          targetSubdir = "ourteam";
        }
        targetFolder = path.join(uploadsDir, targetSubdir);
        urlPrefix = "/src/images";
      }

      const safeFilename = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      
      if (!fs.existsSync(targetFolder)) {
        fs.mkdirSync(targetFolder, { recursive: true });
      }
      
      const targetFilePath = path.join(targetFolder, safeFilename);
      fs.writeFileSync(targetFilePath, buffer);

      // Also copy to dist folder if dist directory exists (avoids stale production cache)
      if (fs.existsSync(path.join(process.cwd(), "dist"))) {
        const distFolder = isMobileApp
          ? path.join(process.cwd(), "dist", "src", "mobile apps")
          : path.join(process.cwd(), "dist", "src", "images", targetSubdir);
        if (!fs.existsSync(distFolder)) {
          fs.mkdirSync(distFolder, { recursive: true });
        }
        try {
          fs.writeFileSync(path.join(distFolder, safeFilename), buffer);
        } catch (copyErr: any) {
          console.error(`[UPLOAD SYSTEM] Warning: Failed to sync uploaded image to dist:`, copyErr.message);
        }
      }

      // Sync uploaded image to Firebase Firestore - await database sync
      finalUrlPath = isMobileApp 
        ? `${urlPrefix}/${safeFilename}`
        : (targetSubdir ? `${urlPrefix}/${targetSubdir}/${safeFilename}` : `${urlPrefix}/${safeFilename}`);
      try {
        await saveUploadedFileToFirebase(finalUrlPath, base64);
        console.log(`[BACKEND UPLOAD] Image successfully synced to database: "${finalUrlPath}"`);
      } catch (err: any) {
        console.error("[UPLOAD SYNC] Failed to sync uploaded image to Firebase:", err.message);
      }

      console.log(`[BACKEND UPLOAD] Image successfully uploaded and stored locally: "${finalUrlPath}"`);

      return res.json({ 
        success: true, 
        path: getAttachmentUrl(finalUrlPath) 
      });
    } catch (error: any) {
      console.error("Error writing image:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // POST /api/delete-file
  app.post("/api/delete-file", requireAdmin, (req, res) => {
    try {
      const { fileUrl } = req.body;
      if (!fileUrl) {
        return res.status(400).json({ success: false, error: "Missing fileUrl" });
      }
      deleteUploadedFileFromFirebase(fileUrl).catch(() => {});
      deleteLocalFile(fileUrl);
      return res.json({ success: true, message: `File deleted successfully: ${fileUrl}` });
    } catch (error: any) {
      console.error("Error deleting file:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // Secure proxy route to serve attachments while completely hiding the original filesystem paths
  app.get("/attachments/:encoded", (req, res) => {
    try {
      const encoded = req.params.encoded;
      const decodedPath = deobfuscatePath(encoded);
      if (!decodedPath) {
        console.warn(`[SECURE ATTACHMENT] Failed to decode attachment token: "${encoded}"`);
        return res.status(404).send("File not found or invalid path token.");
      }

      let fullPath = "";
      if (decodedPath === "/Asia Link Services Company Profile.pdf") {
        fullPath = path.join(publicDir, "Asia Link Services Company Profile.pdf");
      } else if (decodedPath.includes("company_logo") || decodedPath.includes("favicon.")) {
        const fileName = path.basename(decodedPath);
        fullPath = path.join(publicDir, fileName);
        if (!fs.existsSync(fullPath)) {
          fullPath = path.join(uploadsDir, fileName);
        }
      } else if (decodedPath.startsWith("/src/mobile apps/")) {
        const subPath = decodedPath.slice("/src/mobile apps/".length);
        fullPath = path.join(mobileAppsDir, subPath);
      } else if (decodedPath.startsWith("/src/images/")) {
        const subPath = decodedPath.slice("/src/images/".length);
        fullPath = path.join(uploadsDir, subPath);
      } else if (decodedPath.startsWith("/uploads/")) {
        const subPath = decodedPath.slice("/uploads/".length);
        fullPath = path.join(uploadsDir, subPath);
      } else if (decodedPath.startsWith("/")) {
        fullPath = path.join(uploadsDir, decodedPath.slice(1));
      } else {
        fullPath = path.join(uploadsDir, decodedPath);
      }

      if (fs.existsSync(fullPath)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        const ext = path.extname(fullPath).toLowerCase();
        if (ext === ".apk" || ext === ".ipa" || ext === ".zip" || ext === ".dmg" || ext === ".exe" || req.query.download === "true") {
          const originalName = path.basename(fullPath);
          res.setHeader("Content-Disposition", `attachment; filename="${originalName}"`);
        }
        return res.sendFile(fullPath);
      } else {
        // Fallback check in production dist
        if (decodedPath.startsWith("/src/mobile apps/")) {
          const subPath = decodedPath.slice("/src/mobile apps/".length);
          const fallbackPath = path.join(process.cwd(), "dist", "src", "mobile apps", subPath);
          if (fs.existsSync(fallbackPath)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
            const ext = path.extname(fallbackPath).toLowerCase();
            if (ext === ".apk" || ext === ".ipa" || ext === ".zip" || ext === ".dmg" || ext === ".exe" || req.query.download === "true") {
              const originalName = path.basename(fallbackPath);
              res.setHeader("Content-Disposition", `attachment; filename="${originalName}"`);
            }
            return res.sendFile(fallbackPath);
          }
        } else if (decodedPath.startsWith("/src/images/")) {
          const subPath = decodedPath.slice("/src/images/".length);
          const fallbackPath = path.join(process.cwd(), "dist", "src", "images", subPath);
          if (fs.existsSync(fallbackPath)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
            const ext = path.extname(fallbackPath).toLowerCase();
            if (ext === ".apk" || ext === ".ipa" || ext === ".zip" || ext === ".dmg" || ext === ".exe" || req.query.download === "true") {
              const originalName = path.basename(fallbackPath);
              res.setHeader("Content-Disposition", `attachment; filename="${originalName}"`);
            }
            return res.sendFile(fallbackPath);
          }
        }
        console.warn(`[SECURE ATTACHMENT] Decoded path "${decodedPath}" does not exist on disk at "${fullPath}"`);
        return res.status(404).send("Attachment not found on server.");
      }
    } catch (err: any) {
      console.error("[SECURE ATTACHMENT] Error serving attachment:", err);
      return res.status(500).send("Internal server error.");
    }
  });

  // Intercept specific dynamically uploaded files at the root (PDF and hero background) if they exist in the persistent directory
  app.get("/:filename", (req, res, next) => {
    const filename = req.params.filename;
    if (filename === "Asia Link Services Company Profile.pdf" || filename.startsWith("hero_background.")) {
      const persistentFilePath = path.join(publicDir, filename);
      if (fs.existsSync(persistentFilePath)) {
        return res.sendFile(persistentFilePath);
      }
    }
    next();
  });

  // Support legacy URLs (e.g. /uploads/image/) by rewriting them to /uploads/images/
  app.use("/uploads/image/:filename", (req, res) => {
    res.redirect(301, `/uploads/images/${req.params.filename}`);
  });

  // Automatically redirect direct file requests to their secure obfuscated path to prevent physical path leakage
  app.get("/uploads/*", (req, res, next) => {
    const secureUrl = getAttachmentUrl(req.path);
    if (secureUrl && secureUrl !== req.path) {
      return res.redirect(302, secureUrl);
    }
    next();
  });

  app.get("/src/images/*", (req, res, next) => {
    const secureUrl = getAttachmentUrl(req.path);
    if (secureUrl && secureUrl !== req.path) {
      return res.redirect(302, secureUrl);
    }
    next();
  });

  app.get("/src/mobile apps/*", (req, res, next) => {
    const secureUrl = getAttachmentUrl(req.path);
    if (secureUrl && secureUrl !== req.path) {
      return res.redirect(302, secureUrl);
    }
    next();
  });

  // Serve persistent uploads folder statically in BOTH dev and prod mode
  app.use("/uploads", express.static(uploadsDir, {
    maxAge: 31536000000,
    immutable: true,
    etag: true
  }));

  // Serve direct /src/images paths statically in BOTH dev and prod mode
  app.use("/src/images", express.static(uploadsDir, {
    maxAge: 31536000000,
    immutable: true,
    etag: true
  }));

  // Serve direct /src/mobile apps paths statically in BOTH dev and prod mode
  app.use("/src/mobile apps", express.static(mobileAppsDir, {
    maxAge: 31536000000,
    immutable: true,
    etag: true
  }));

  // Serve persistent uploads folder statically from dist images directory in production as fallback
  if (process.env.NODE_ENV === "production") {
    app.use("/uploads", express.static(path.join(process.cwd(), "dist", "src", "images"), {
      maxAge: 31536000000,
      immutable: true,
      etag: true
    }));
    app.use("/src/images", express.static(path.join(process.cwd(), "dist", "src", "images"), {
      maxAge: 31536000000,
      immutable: true,
      etag: true
    }));
    app.use("/src/mobile apps", express.static(path.join(process.cwd(), "dist", "src", "mobile apps"), {
      maxAge: 31536000000,
      immutable: true,
      etag: true
    }));
  }

  // --- Automated Celebration Email Engine (Auto-Run System) ---
  async function runAutomatedCelebrationChecks() {
    console.log("[AUTO RUN SYSTEM] Initiating scheduled birthday and company anniversary checks...");
    try {
      const today = new Date();
      const currentMonth = today.getMonth() + 1; // 1-12
      const currentDate = today.getDate();
      const currentYear = today.getFullYear();

      // 1. Check Birthdays
      const team = (db.getTeam() || []) as any[];
      team.forEach(async (member) => {
        if (member.dob && member.email && member.email.trim().includes("@")) {
          const dobParts = member.dob.split("-");
          if (dobParts.length === 3) {
            const mMonth = parseInt(dobParts[1], 10);
            const mDay = parseInt(dobParts[2], 10);

            if (currentMonth === mMonth && currentDate === mDay) {
              const email = member.email.trim();
              const name = member.name || "Valued Team Member";
              const role = member.role || "Team Member";
              const memberId = member.id || email;
              const sentKey = `birthday_email_sent_${memberId}_${currentYear}`;

              if (hasEmailBeenSent(sentKey)) {
                console.log(`[AUTO RUN SYSTEM] Birthday email for ${name} already sent today. Skipping.`);
                return;
              }

              console.log(`[AUTO RUN SYSTEM] Today is ${name}'s birthday! Triggering automated celebration email...`);
              currentlySendingEmails.add(sentKey);

              try {
                reloadAdminConfig();
                const companyMeta = { name: "Asia Link Services (P.) Ltd." };

                if (configStore.smtpUser && configStore.smtpPass) {
                  const transporter = createSmtpTransporter();
                  const htmlContent = getEmailTemplate(
                    `Happy Birthday, ${name}!`,
                    `Warmest wishes from your Asia Link family`,
                    `
                    <h2 class="section-title">Wishing You a Wonderful Birthday!</h2>
                    <p>Dear <b>${name}</b>,</p>
                    <p>Today, the entire team at <b>${companyMeta.name}</b> joins together to celebrate you! As our esteemed <b>${role || "Team Member"}</b>, your contributions, dedication, and amazing spirit make our workspace incredibly special.</p>
                    
                    <div class="message-box" style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 16px; border-radius: 4px; margin: 20px 0; font-style: italic; color: #475569; text-align: center;">
                      "May this birthday bring you abundant joy, robust health, and grand career heights. Thank you for your continued excellence!"
                    </div>

                    <p>We are truly proud to have you as part of our core family. Have a fantastic day of celebration with your loved ones!</p>
                    
                    <p>With warm regards & warmest thoughts,<br><b>Your Asia Link Services Family</b></p>
                    `
                  );

                  await transporter.sendMail({
                    from: `"${companyMeta.name}" <${configStore.smtpUser}>`,
                    to: email,
                    subject: `Happy Birthday ${name}! - Warmest Wishes from ${companyMeta.name}`,
                    html: htmlContent
                  });
                  console.log(`[AUTO RUN SYSTEM] Successfully sent birthday email to ${name} (${email})`);
                } else {
                  console.log(`[AUTO RUN SYSTEM - SMTP Not Configured] Simulating birthday email to: ${name} (${email})`);
                }
                markEmailAsSent(sentKey);
              } catch (err: any) {
                console.error(`[AUTO RUN SYSTEM] Error sending birthday email to ${name}:`, err.message);
              } finally {
                currentlySendingEmails.delete(sentKey);
              }
            }
          }
        }
      });

      // 2. Check Company Anniversary
      let cmsData: any = {};
      try {
        cmsData = db.getCmsData() || {};
      } catch (err) {}

      const establishedDateStr = cmsData.establishedDate || "1998-08-23";
      const estParts = establishedDateStr.split("-");
      if (estParts.length === 3) {
        const estMonth = parseInt(estParts[1], 10);
        const estDay = parseInt(estParts[2], 10);

        if (currentMonth === estMonth && currentDate === estDay) {
          const sentKey = `anniversary_email_sent_${currentYear}`;

          if (hasEmailBeenSent(sentKey)) {
            console.log(`[AUTO RUN SYSTEM] Company Anniversary emails for ${currentYear} already sent today. Skipping.`);
            return;
          }

          const establishedYear = new Date(establishedDateStr).getFullYear() || 1998;
          const years = currentYear - establishedYear;

          console.log(`[AUTO RUN SYSTEM] Today is Company Anniversary (${years} Years of Excellence)! Triggering automated emails to branches and staff...`);
          currentlySendingEmails.add(sentKey);

          try {
            const teamMembers = (db.getTeam() || []) as any[];
            const branches = (db.getBranches() || []) as any[];

            interface Recipient {
              email: string;
              name: string;
              type: "staff" | "branch";
              branchName?: string;
            }

            const recipients: Recipient[] = [];
            teamMembers.forEach(m => {
              if (m.email && m.email.trim().includes("@")) {
                recipients.push({
                  email: m.email.trim(),
                  name: m.name || "Valued Team Member",
                  type: "staff"
                });
              }
            });

            branches.forEach(b => {
              if (b.email && b.email.trim().includes("@")) {
                recipients.push({
                  email: b.email.trim(),
                  name: b.contactPersonName || "Branch Representative",
                  type: "branch",
                  branchName: b.name || "Regional"
                });
              }
            });

            if (recipients.length > 0) {
              reloadAdminConfig();
              const companyMeta = { name: "Asia Link Services (P.) Ltd." };

              if (configStore.smtpUser && configStore.smtpPass) {
                const transporter = createSmtpTransporter();

                const emailPromises = recipients.map(async (rec) => {
                  let greeting = `Dear <b>${rec.name}</b>,`;
                  let roleDescription = `You are the backbone of our recruitment network, connecting thousands of talented Nepali workers with life-changing global opportunities.`;
                  
                  if (rec.type === "branch") {
                    greeting = `Dear <b>${rec.name}</b> (${rec.branchName} Branch),`;
                    roleDescription = `As a vital regional branch of our agency, your local presence, administrative excellence, and candidate outreach form a cornerstone of our organization's recruitment success, connecting talented individuals with premium global opportunities.`;
                  }

                  const htmlContent = getEmailTemplate(
                    `${years} Years of Sourcing Excellence`,
                    `Celebrating Our Company Anniversary!`,
                    `
                    <h2 class="section-title">Celebrating Our Company Anniversary!</h2>
                    <p>${greeting}</p>
                    <p>Today marks a major milestone as we celebrate <b>${years} Years of Excellence</b> at <b>${companyMeta.name}</b>!</p>
                    
                    <p>${roleDescription}</p>
                    
                    <p>On this auspicious occasion, we extend our heartfelt gratitude to:</p>
                    <ul style="padding-left: 20px; line-height: 1.8;">
                      <li>Our <b>dedicated branch offices & regional representatives</b> whose extensive outreach ensures exceptional candidate relations.</li>
                      <li>Our <b>diligent staff members</b> whose hard work drives our day-to-day operations with zero compromise.</li>
                      <li>Our <b>families, friends, and support systems</b> whose constant motivation helps us scale new heights.</li>
                    </ul>

                    <p>Thank you for being an indispensable pillar of our grand legacy. We look forward to many more years of unmatched milestones and shared accomplishments.</p>
                    
                    <p>With highest appreciation,<br><b>The Executive Board</b><br>${companyMeta.name}</p>
                    `
                  );

                  try {
                    await transporter.sendMail({
                      from: `"${companyMeta.name}" <${configStore.smtpUser}>`,
                      to: rec.email,
                      subject: `Happy Company Anniversary! Celebrating ${years} Years of Excellence - ${companyMeta.name}`,
                      html: htmlContent
                    });
                    console.log(`[AUTO RUN SYSTEM] Successfully sent anniversary email to ${rec.email} (${rec.type})`);
                  } catch (mailErr: any) {
                    console.error(`[AUTO RUN SYSTEM] Failed to send anniversary email to ${rec.email}:`, mailErr.message);
                  }
                });

                await Promise.all(emailPromises);
              } else {
                console.log(`[AUTO RUN SYSTEM - SMTP Not Configured] Simulating company anniversary emails to ${recipients.length} recipients...`);
              }
              markEmailAsSent(sentKey);
            }
          } catch (err: any) {
            console.error("[AUTO RUN SYSTEM] Error sending company anniversary emails:", err.message);
          } finally {
            currentlySendingEmails.delete(sentKey);
          }
        }
      }
    } catch (err: any) {
      console.error("[AUTO RUN SYSTEM] Error during checks:", err);
    }
  }

  // Schedule background check every 12 hours, with initial trigger 15 seconds after booting
  setTimeout(runAutomatedCelebrationChecks, 15000);
  setInterval(runAutomatedCelebrationChecks, 12 * 60 * 60 * 1000);

  // --- Vite & Production asset rendering ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    
    // Aggressive caching options for production static assets (1 year max-age, immutable)
    const cacheOptions = {
      maxAge: 31536000000, // 1 year in milliseconds
      immutable: true,
      etag: true,
      setHeaders: (res: any, filePath: string) => {
        // Prevent caching of index.html so updates are immediate
        if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        }
      }
    };

    // Support serving src/images and src/assets from both the source folder and production folder
    app.use("/src/images", express.static(path.join(process.cwd(), "src/images"), cacheOptions));
    app.use("/src/images", express.static(path.join(process.cwd(), "dist", "src", "images"), cacheOptions));
    app.use("/src/assets", express.static(path.join(process.cwd(), "src/assets"), cacheOptions));
    app.use("/src/assets", express.static(path.join(process.cwd(), "dist", "src", "assets"), cacheOptions));
    app.use("/src/mobile apps", express.static(path.join(process.cwd(), "src/mobile apps"), cacheOptions));
    app.use("/src/mobile apps", express.static(path.join(process.cwd(), "dist", "src", "mobile apps"), cacheOptions));
    app.use(express.static(distPath, cacheOptions));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const networkIp = (() => {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      const networkInterface = interfaces[name];
      if (networkInterface) {
        for (const iface of networkInterface) {
          const item = iface as any;
          const family = typeof item.family === "string" ? item.family : `IPv${item.family}`;
          if (family === "IPv4" && !item.internal) {
            return item.address;
          }
        }
      }
    }
    return null;
  })();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n  \x1b[32m➜\x1b[0m  \x1b[1mALS FULLSTACK SERVER\x1b[22m`);
    console.log(`  \x1b[32m➜\x1b[0m  Local:   \x1b[36mhttp://localhost:${PORT}/\x1b[0m`);
    if (networkIp) {
      console.log(`  \x1b[32m➜\x1b[0m  Network: \x1b[36mhttp://${networkIp}:${PORT}/\x1b[0m`);
    }
    console.log(`  \x1b[32m➜\x1b[0m  Press \x1b[1mctrl+c\x1b[22m to stop the server\n`);
  });
}

startServer();
