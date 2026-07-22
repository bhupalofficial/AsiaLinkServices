# Asia Link Services Pvt. Ltd. — Web Application Hub

A highly optimized, professional, and secure corporate web application and recruitment governance portal built for **Asia Link Services Pvt. Ltd.** (Government License: 119/055/056), a premier human resources and ethical worker placement agency based in Kathmandu, Nepal.

---

## 🎯 Strategic Overview & Vision

This application serves as the digital front-face and compliance enforcement engine for Asia Link Services Pvt. Ltd. It is designed to bridge qualified Nepalese human capital with elite international enterprises while adhering to responsible recruitment guidelines (including RBA code of conduct and ethical sourcing standards).

---

## 🔍 SEO & Search Engine Optimization Architecture

The platform implements a multi-layer Search Engine Optimization strategy to maximize indexability, organic search presence, and professional branding across international markets.

### 1. Dynamic Client-Side Head Injection (`react-helmet` equivalent)
The application dynamically synchronizes document titles, descriptions, and tag arrays during runtime. Whenever a user navigates between corporate sections or views specific international demands:
- **Title Tag Management:** Page-specific display titles are set immediately (e.g. `Apply: Structural Welder in Malaysia | Asia Link Services`).
- **Meta Description & Keywords:** Dynamic adjustments represent specific salary details, visa quotas, and recruiter instructions.
- **Canonical Optimization:** Preserves canonical indexing pointers (`asialinkservices.com`) across multiple local and global domains.

### 2. Structured Metadata & JSON-LD Rich Snippets
The system includes valid, rich schema markups injected in the global HTML context to boost SERP rankings:
- **RecruitmentAgency Schema:** Informs crawlers about physical branch address locations, corporate emails, opening hours, local geo-coordinates, and licensed credentials.
- **Social Graph Optimization:** Comprehensive Open Graph (OG) and Twitter Card mappings display unified branding cards when sharing URLs on Slack, LinkedIn, or Facebook.

---

## 🚀 Key Features & Enterprise Modules

- **Ethical Recruitment Sourcing Portal:** Real-time listings of verified international job demands categorized by sector, salary range, recruitment quota, and certified company listings.
- **Fully Integrated CMS Admin Panel:** Complete control center to manage active demands, review candidate application logs, send secure emails, and customize live notices.
- **Dynamic File Synchronization & Self-Healing:** Automatic sync processes replication tasks with cloud storage backends, coupled with real-time timestamp-based cache-busting for company logos and hero backgrounds.
- **Interactive Province Demographics Map:** Clean data-visualization mapping candidate demographics and historical placements from various Nepalese provinces.
- **Hardened Security & Brute-Force Shields:** High-security administrative entrance restricting continuous login attempts and enforcing secure SMTP mail handshakes.

---

## 🛠️ Local Development & Environment Setup

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm** or **bun** packagers

### 1. Installation
Clone the repository and install the baseline modules:
```bash
npm install
```

### 2. Configuration Settings
Create a `.env` file in the root folder. You can reference `.env.example` as a template:
```env
# Server Ingress Port
PORT=3000

# Administrative Credentials
ADMIN_EMAIL=admin@asialinkservices.com
ADMIN_PASSWORD=change_this_secure_password_in_production

# Optional SMTP Settings for Notification Alerts
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_gmail_user@gmail.com
SMTP_PASS=your_gmail_app_password
```

### 3. Run Development Server
To launch the hot-rebuilding server locally on port 3000:
```bash
npm run dev
```

---

## 📦 Production Builds & Process Management

### Method A: 🐳 Containerized Deployments (Docker & Compose)
Docker isolates development environments from production machines, offering multi-stage build pipelines and robust volume mounts.

1. **Spin Up Containers:**
   ```bash
   docker compose up -d --build
   ```
2. **Persistence Guarantee:**
   The compose setup maps a persistent host volume `asialink-data` to `/app/data` to protect candidate uploads and JSON database records against sudden container recreation.

---

### Method B: 🟢 Native PM2 Process Manager (VPS Hosting)
For direct Linux virtual machines (Ubuntu, Debian, CentOS), utilize PM2 to run the compiled application in the background as an auto-restarting system daemon.

1. **Compile Application Assets:**
   ```bash
   npm run build
   ```
2. **Launch Node Service:**
   ```bash
   PORT=3000 NODE_ENV=production pm2 start dist/server.cjs --name "asialink-portal"
   ```
3. **Register Boot Startup Scripts:**
   ```bash
   pm2 startup
   pm2 save
   ```

---

### Method C: ☁️ Google Cloud Run
As a fully-bundled CJS server module, the code is optimized for instant cloud deployments.
- Build and push your image to **Google Artifact Registry**.
- Run a serverless instance in **Google Cloud Run** with port `3000` mapped.
- Provide database persistence via Firebase Firestore connection (fully supported out of the box).

---

## 🔒 Gmail SMTP Setup Guide

To ensure automatic candidate notifications, the admin workspace integrates with secure mail routers.

1. Navigate to your **Google Account Settings** -> **Security**.
2. Enable **2-Step Verification** (Mandatory prerequisite).
3. Search for **App Passwords** and generate a custom key for "Mail".
4. Copy the resulting 16-character code (e.g. `abcd efgh ijkl mnop`).
5. Insert this code into the SMTP password block inside the **Admin Panel -> Settings** workspace or your local configuration file.

---

## 📝 Compliance & Regulatory Declarations

- **Government License Number:** 119/055/056
- **Quality Assurance Standard:** ISO 9001:2015 Certification
- **Ethical Recruitment Sourcing:** Fully compliant with the Responsible Business Alliance (RBA) guidelines on fair wages, transparent employer-pays-fees contracts, and zero passport retention rules.
