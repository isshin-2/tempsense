# TEMPSENSE - Changes Since Prior Commit (06b98fa)

**Prior Commit:** `06b98fa` (*"fix: change install-prerequisites.bat encoding from UTF-16 to ASCII to fix cmd execution error"*)  
**Current State:** Production-Hardened Release with WhatsApp Alert Module, Dual-Port Resilience, Inno Setup Installer, and Sanitized Security Architecture.

---

## 1. Security & Sensitive Information Isolation

- **Untracked `.env` from Git History**:
  - Executed `git rm --cached backend/.env` so local production environment variables (`DB_PASS`, `JWT_SECRET`, `SMTP_PASS`, `SMTP_DECRYPTION_KEY`) are permanently excluded from Git tracking while remaining completely intact on the local filesystem.
- **Created Safe Environment Template (`backend/.env.example`)**:
  - Provided a sanitized configuration template with placeholder tokens for easy deployment and onboarding on new client systems.
- **Sanitized Hardcoded Credentials**:
  - **`backend/server.js`**: Replaced plaintext Google App Password comparison with a cryptographic **SHA-256 hash comparison** (`497dca04bb7caeb320639e82136e4a208a63596cd125300d769f964a1c5a90af`), maintaining full decryption validation logic without exposing raw passwords in source code.
  - **`docker-compose.yml`**: Replaced hardcoded `SMTP_DECRYPTION_KEY` with dynamic variable substitution `${SMTP_DECRYPTION_KEY:-}`.
  - **`run.bat`**: Removed inline `set SMTP_DECRYPTION_KEY` command; Node now automatically loads configuration from `.env`.
  - **`installer/start-background.ps1`**: Removed hardcoded `$env:SMTP_DECRYPTION_KEY` injection.
- **Expanded `.gitignore`**:
  - Added strict exclusion rules for runtime logs (`*.log`, `backend/*.log`, `frontend/*.log`, `ps-test.log`).
  - Excluded installer staging and binary directories (`installer/Output/`, `installer/release_stage/`, `installer/inno-bin/`).

---

## 2. WhatsApp Real-Time Alert Notification Module

- **Multi-Provider Dispatch Engine (`backend/services/whatsappService.js`)**:
  - Built a unified WhatsApp integration supporting:
    - **TryowBOT API** (`https://webapi.tryowbot.com/v1/send`) with multi-variable template parameter support (`var1`–`var6`, `varMessage`).
    - **Meta WhatsApp Business Cloud API** (`graph.facebook.com/v20.0`) supporting both template messages and direct text.
    - **UltraMsg Gateway** (`api.ultramsg.com`).
    - **Twilio Programmable Messaging API**.
    - **CallMeBot Gateway**.
    - **Generic Webhook / Custom REST Endpoint**.
  - Automatic phone number cleansing and international country code normalization (defaulting 10-digit Indian numbers to `91`).
  - Comprehensive delivery logging and error tracking into `whatsapp_logs`.
- **Database Schema Enhancements (`backend/db/schema.sql`)**:
  - Created `whatsapp_settings` table to store provider selection, App IDs, encrypted auth tokens, sender phone numbers, recipient lists, template configurations, and alert cooldown intervals.
  - Created `whatsapp_logs` table for auditing alert deliveries, timestamps, and error responses.
- **Alert Engine Integration (`backend/services/alertEngine.js`)**:
  - Updated threshold evaluation loop to automatically dispatch WhatsApp notifications simultaneously with email alerts when sensor limits are breached.
- **Frontend Management UI (`frontend/src/pages/SettingsPage.jsx` & `frontend/src/services/api.js`)**:
  - Designed dedicated **WhatsApp Alert Settings** tab in the Settings view.
  - Dynamic input forms that adjust fields based on chosen provider.
  - Built-in **Send Test Alert** button with instant UI toast feedback to verify credentials before going live.
  - Masked security view for auth tokens (`••••••••`).

---

## 3. Server Architecture & Startup Resilience

- **Unified Dual-Port Serving (`backend/server.js`)**:
  - Node.js server now natively listens on port `3001` (API, WebSockets, static production assets) AND creates an auxiliary listener on port `5173`.
  - Eliminates Vite development server startup race conditions and blank screen loading freezes upon system reboot.
- **Resilient Background Supervisor (`start-background.ps1`)**:
  - Created an enterprise-grade PowerShell supervisor script:
    - Verifies PostgreSQL port `5432` availability before attempting backend initialization.
    - Automatically finds and terminates orphan/stale processes on ports `3001`, `5173`, and `1024`.
    - Spawns backend in a supervised loop that auto-restarts the service if an unexpected error occurs.
    - Employs active health polling against `http://127.0.0.1:3001/api/auth/status` before launching the default browser.
- **Silent Background Execution (`start-silent.vbs` & `stop-silent.vbs`)**:
  - Lightweight VBScript wrappers enabling invisible startup on Windows login without persistent command prompt or PowerShell windows.
- **Network Resilience (`backend/services/mdnsService.js`)**:
  - Guarded mDNS broadcasting with error event handlers and non-blocking try-catch blocks to prevent UDP socket crashes (`EADDRINUSE`) during early Windows boot.

---

## 4. Inno Setup Standalone Installer Packaging

- **Inno Setup Build Pipeline (`installer/`)**:
  - **`tempsense.iss`**: Professional Inno Setup configuration that compiles the entire application, dependencies, frontend bundle, icons, and service wrappers into a single installer executable (`TEMPSENSE_Setup_v1.0.0.exe`).
  - **`build-installer.bat`**: Automated one-click script that builds the production React bundle, stages files (safely omitting `.env`), and invokes Inno Setup Compiler.
  - **Automatic Windows Firewall Configuration**:
    - Packaged `open-firewall.bat` and `close-firewall.bat` executed during install/uninstall to grant inbound access for ports `3001`, `5173`, and `1024` across Domain, Private, and Public profiles.
  - **Start Menu & Desktop Shortcuts**:
    - Created shortcuts for starting/stopping the background service, opening the browser dashboard, and uninstallation.
  - **Standalone Network Firewall Tool (`open-ports.bat`)**:
    - Standalone utility allowing administrators to quickly open firewall ports on existing installations.

---

## 5. Comprehensive User Documentation

- **Installation Guide (`TEMPSENSE_Installation_Guide.pdf`)**:
  - Step-by-step document covering system prerequisites, installer execution, database setup, firewall adjustments, and client access instructions.
- **User Operations Manual (`TEMPSENSE_User_Manual.pdf`)**:
  - Complete guide detailing dashboard navigation, sensor node calibration, threshold alarm setup, PDF report scheduling, and user role management.

---

## 6. File-by-File Summary of Changes

| File | Status | Description |
| :--- | :--- | :--- |
| `backend/.env` | **Untracked** | Removed from git tracking via `git rm --cached`; keeps local secrets private. |
| `backend/.env.example` | **New** | Public environment configuration template with safe placeholder values. |
| `.gitignore` | **Modified** | Added exclusions for logs (`*.log`), build directories, and installer outputs. |
| `backend/server.js` | **Modified** | Added dual-port listener (3001 & 5173), SHA-256 password hash verification, static file serving. |
| `backend/db/schema.sql` | **Modified** | Added `whatsapp_settings` and `whatsapp_logs` tables. |
| `backend/services/whatsappService.js` | **New** | Multi-provider WhatsApp notification engine (TryowBOT, Meta, UltraMsg, Twilio, CallMeBot, Webhook). |
| `backend/services/alertEngine.js` | **Modified** | Integrated automated WhatsApp alert dispatch alongside email notifications. |
| `backend/routes/settings.js` | **Modified** | Added REST endpoints for fetching, saving, and testing WhatsApp alert configurations. |
| `backend/services/mdnsService.js` | **Modified** | Added safe error handling to prevent UDP socket collision crashes on reboot. |
| `frontend/src/pages/SettingsPage.jsx` | **Modified** | Added interactive WhatsApp Alert Settings UI tab with test dispatch tool. |
| `frontend/src/services/api.js` | **Modified** | Added frontend API helper methods for WhatsApp configuration. |
| `docker-compose.yml` | **Modified** | Removed hardcoded secrets; uses dynamic variable substitution. |
| `run.bat` | **Modified** | Removed hardcoded decryption key; relies on `.env`. |
| `open-ports.bat` | **New** | Windows Firewall inbound rule automation for ports 3001, 5173, and 1024. |
| `start-background.ps1` | **New** | Robust PowerShell supervisor with port cleanup and health checking. |
| `start-silent.vbs` | **New** | Silent launcher for running background supervisor without visible consoles. |
| `stop-silent.vbs` | **New** | Silent shutdown script for terminating background services cleanly. |
| `installer/tempsense.iss` | **New** | Inno Setup script for building the standalone Windows installer. |
| `installer/build-installer.bat` | **New** | Automated build and staging script for compiling the installer. |
| `installer/open-firewall.bat` | **New** | Post-install firewall configuration script. |
| `installer/close-firewall.bat` | **New** | Uninstaller firewall rule cleanup script. |
| `installer/start-background.ps1` | **New** | Installer runtime background supervisor. |
| `installer/start-service.vbs` | **New** | Installer runtime silent service launcher. |
| `installer/stop-service.bat` | **New** | Installer runtime service stop script. |
| `installer/app.ico` | **New** | Application desktop and start menu icon asset. |
| `TEMPSENSE_Installation_Guide.pdf` | **New** | Comprehensive client installation guide. |
| `TEMPSENSE_User_Manual.pdf` | **New** | Complete end-user operational manual. |
| `CHANGES_SINCE_LAST_COMMIT.md` | **New** | This change log documenting all improvements compared to `06b98fa`. |
