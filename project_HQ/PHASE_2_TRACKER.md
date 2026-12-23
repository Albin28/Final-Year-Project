# NexusERP — Phase 2 Tracker & Implementation Log
**Scope**: Remaining 20% Implementation (Payments, Free Cloud Deployment, PWA App)  
**Phase 1 Baseline**: Frozen in [CURRENT_STATUS.md](./CURRENT_STATUS.md) & [PROJECT_DETAILS.md](./PROJECT_DETAILS.md)  
**Last Updated**: 23 December 2026  

---

## 1. Locked Phase 2 Objectives

| # | Pillar | Description | Status | Priority |
| :--- | :--- | :--- | :--- | :--- |
| **P2-1** | **POS Payment & UPI QR System** | Multi-mode POS checkout (`Cash`, `Card`, `UPI QR`) with a dedicated QR display tab/modal where the cashier verifies & marks the transaction as completed before finalizing the bill and decrementing stock. | ✅ COMPLETED | High |
| **P2-2** | **Free Cloud Deployment** | Dual DB support (`SQLite` local / `PostgreSQL` via `DATABASE_URL` on Neon.tech), production CORS & env config, Frontend on **Vercel**, Backend on **Hugging Face Spaces (Docker)** or **Render**. | ✅ COMPLETED | High |
| **P2-3** | **PWA (Installable App)** | Progressive Web App setup via `vite-plugin-pwa` (manifest, service worker, app icons, offline shell, mobile-responsive POS/Inventory tweaks). | ✅ COMPLETED | High |
| **P2-4** | **Repo & Doc Hygiene** | Fix legacy `01_Project/` path references in docs, verify `test_all_modules.py`, add `.env.example` & root `README.md`. | ✅ COMPLETED | Critical Before GitHub |
| **P2-5** | **3-Mode RBAC, Admin QR Upload & UI Reorganization** | Role-separated UI (`admin`, `manager`, `cashier`), Admin-exclusive Store QR image upload (`system_config`), Cashier-only POS checkout, Manager-only PO restock approval. | ✅ COMPLETED | High |
| **P2-6** | **Audit Trail, Mobile POS Quick-Add & Responsive Grids** | Admin-only `audit_logs` activity trail across all role actions, Tap-to-Add quick product cards in `POS.jsx`, and mobile single-column grid stacking (`<= 768px`). | ✅ COMPLETED | High |
| **P2-7** | **Capacitor Android Studio APK + Server Switcher** | Wrapped React `dist/` into `project/frontend/android/` via `@capacitor/android`, added Cloud/Local Wi-Fi server switcher on Login, and enabled Capacitor CORS origins in `main.py`. | ✅ COMPLETED | High |

### Optional / Stretch Goals (Only if time permits after P2-1 to P2-4)
- **Multi-User RBAC (`Admin`, `Store Manager`, `Cashier`) + Audit Log**
- **Supplier Management linked to $(s, S)$ Lead Time ($L$)**
- **Drift-Triggered Auto-Retraining**

---

## 2. Detailed Implementation Plan

### P2-1: POS Payment & Dynamic UPI QR Checkout
- **Backend (`project/backend`)**:
  - Extend `Sale` / `Bill` model (`models.py`) and Pydantic schemas (`schemas.py`) with:
    - `payment_method`: `"CASH" | "CARD" | "UPI_QR"`
    - `payment_status`: `"COMPLETED" | "PENDING"`
    - `payment_reference`: optional UTR / transaction note
  - Ensure `pos.py` records payment metadata atomically with stock deduction and includes it in Excel export.
- **Frontend (`project/frontend`)**:
  - Add Payment Mode tabs (`Cash`, `Card`, `UPI QR`) in `POS.jsx`.
  - Under `UPI QR` tab: render a live scannable UPI QR (`upi://pay?pa=<merchant_upi>&pn=NexusERP&am=<total>&cu=INR`) with a **"Mark Payment Completed & Generate Bill"** confirmation action for the cashier.
  - Display `payment_method` and `payment_status` on `ThermalReceiptModal.jsx` and `Invoice.jsx`.

### P2-2: Free Cloud Deployment Architecture
- **Target Stack**:
  - **Database**: **Neon.tech** (Free PostgreSQL) — preserves data across server restarts.
  - **Backend**: **Hugging Face Spaces (Docker)** (16 GB RAM free, prevents `prophet`/`scikit-learn` OOM) or **Render Free**.
  - **Frontend**: **Vercel** (Free Vite/React hosting).
- **Code Changes Required**:
  - Update `database.py` to read `DATABASE_URL` env var (fallback to local `project/nexuserp.db` SQLite).
  - Add `psycopg2-binary` to backend dependencies.
  - Configure `CORS_ORIGINS` via env var in `main.py`.
  - Add `Dockerfile` (for HF Spaces / Render) and `vercel.json` (SPA routing rewrites).
  - Keep `forecast_cache.json` pre-warmed so live API stays fast (<50ms) without heavy runtime retraining.

### P2-3: Progressive Web App (PWA)
- **Frontend (`project/frontend`)**:
  - Install `vite-plugin-pwa` and configure `vite.config.js` with `registerType: 'autoUpdate'`, app name (`NexusERP`), theme color, and `192x192` / `512x512` PNG icons.
  - Verify installability in Chrome/Edge (`Install NexusERP` prompt) and Android "Add to Home Screen".
  - Audit mobile viewport responsiveness on `POS.jsx`, `Inventory.jsx`, and `Dashboard.jsx`.

---

## 3. Database & API Changelog (Phase 2)
*(To be updated as each feature is implemented — use directly in Final Report)*

### P2-1: POS Payment Modes & Dynamic UPI QR (5 Dec 2026)
- **Database (`models.py`, `database.py`)**: Added `payment_method` (`CASH` / `CARD` / `UPI_QR`), `payment_status` (`COMPLETED` / `PENDING`), and `payment_reference` (nullable UTR/auth ref) to `bills` table with idempotent startup column migration (`_ensure_bill_payment_columns()`).
- **API (`schemas.py`, `routers/pos.py`)**: Extended `BillCreate`, `BillResponse`, and `BillSummaryResponse` with payment fields; added server-side validation in `POST /pos/bills`.
- **Frontend (`POS.jsx`, `ThermalReceiptModal.jsx`)**: Added `Cash`, `Card`, and `UPI QR` tabs using `qrcode.react` (`upi://pay?pa=...&pn=NexusERP&am=...&cu=INR`), cashier **"Mark UPI Payment Completed"** confirmation gate, Recent Bills payment column, and thermal receipt payment mode/reference display.
- **Verification**: `vite build` passed (1.93s); `database.init_db()` migration verified on `nexuserp.db`.

### P2-5: 3-Mode RBAC, Admin QR Upload & Frontend Reorganization (8 Dec 2026)
- **Backend RBAC (`models.py`, `database.py`, `schemas.py`, `routers/auth.py`)**: Added `role` column (`admin`, `manager`, `cashier`) to `users` with idempotent migration & seeded demo accounts (`admin`/`admin123`, `manager`/`manager123`, `cashier`/`cashier123`). Embedded `role` in JWT tokens, added `require_role(...)` dependency, and `PATCH /api/auth/users/{id}/role`.
- **Role-Exclusive APIs**:
  - `routers/settings.py` (`GET/PUT/DELETE /api/settings/qr`): Admin-only store QR image upload (base64 in `system_config`, max 500 KB) and fallback UPI ID.
  - `routers/pos.py`: `POST /api/pos/bills` restricted to `cashier`.
  - `routers/purchase_orders.py`: `POST /api/po/auto-generate-low-stock`, `POST /api/po/`, and `PATCH /api/po/{id}/status` restricted to `manager`.
- **Frontend Reorganization (`project/frontend/src/pages/`)**: Reorganized pages into `admin/` (`Accounts.jsx`, `FinancialAnalytics.jsx`, `QRSettings.jsx`), `cashier/` (`POS.jsx`, `Invoice.jsx`), `manager/` (`Inventory.jsx`, `PurchaseOrders.jsx`), and `shared/` (`Dashboard.jsx`, `Login.jsx`, `Register.jsx`). Updated `App.jsx` with `RoleRoute` guards, `Sidebar.jsx` with mode-specific navigation, and `POS.jsx` to display Admin's uploaded QR.
- **Verification**: `vite build` passed (1.67s); DB migration & seeded roles `[('admin', 'admin'), ('manager', 'manager'), ('cashier', 'cashier')]` verified.

### P2-3: Progressive Web App (PWA) Setup (8 Dec 2026)
- **Dependencies (`package.json`)**: Added `vite-plugin-pwa` (`devDependencies`).
- **Assets (`project/frontend/public/`)**: Custom NexusERP logo converted to `pwa-192x192.png`, `pwa-512x512.png`, and `favicon.png`; added live `/api/health` wake-up/status indicator & `autoCapitalize="none"` to `Login.jsx`.
- **Configuration (`vite.config.js`, `index.html`)**: Configured `VitePWA` (`registerType: 'autoUpdate'`, standalone display, `manifest.webmanifest`, Workbox service worker `sw.js`) and added `theme-color` + `apple-touch-icon` metadata.

### P2-2: Free Cloud Deployment Prep (8 Dec 2026)
- **Dual Database (`database.py`)**: Added `DATABASE_URL` env var support (normalizes `postgres://` to `postgresql://`, uses `pool_pre_ping=True` for PostgreSQL, falls back to local SQLite `project/nexuserp.db`).
- **CORS & Health (`main.py`)**: Added `CORS_ORIGINS` comma-separated env var support and `GET /api/health` endpoint.
- **Deployment Configs**: Created `project/backend/requirements.txt` (with `psycopg2-binary`), `project/backend/Dockerfile` (Python 3.12 slim, port `7860` / `$PORT`), `project/frontend/vercel.json` (SPA rewrites), and `project/.env.example`.
- **Verification**: `main.py` import & `health_check()` verified (`{'status': 'ok', 'service': 'NexusERP API'}`).
- **Neon PostgreSQL Seeding (8 Dec 2026)**: Installed `psycopg2-binary`, ran `unify_top30_dataset.py` + `database.init_db()` against Neon PostgreSQL (`30` products, `18,386` bills, and `admin`/`manager`/`cashier` accounts verified).
- **Cloud Host Decision (8 Dec 2026)**: Hugging Face Spaces blocked `cpu-basic` downgrade/selection on the free account; switched target backend host to **Render.com (Free Web Service)** + **Vercel** (scheduled for tomorrow).
- **Live Cloud Deployment & Verification (9–10 Dec 2026)**:
  - Added `project/backend/requirements-cloud.txt` (`e16eb6c`) and `psycopg[binary]>=3.1.18` with `postgresql+psycopg://` auto-selection in `database.py` (`378fe45`).
  - Configured production API fallback (`https://nexuserp-api-eqc7.onrender.com/api`) in `project/frontend/src/api/axios.js` (`da496a8`).
  - Added `allow_origin_regex=r"https://.*\.vercel\.app"` in `main.py` and improved network/cold-start error handling + username trimming in `Login.jsx` (`6a0ee1b`).
  - Verified live Render `/api/health` (`200 OK`), CORS preflight & `POST /api/auth/login`, and mobile Vercel login.

### P2-4: Repo & Doc Hygiene (11 Dec 2026)
- **Root Documentation**: Created `README.md` covering Phase 1 & Phase 2 features, 3-role credentials, local setup, cloud stack, and repository layout.
- **Path Alignment**: Updated legacy `01_Project/` references to `project/` in `project_HQ/CURRENT_STATUS.md` and `project_HQ/PROJECT_DETAILS.md`.

### P2-6: Audit Trail, Mobile POS Quick-Add & Responsive Grids (11 Dec 2026)
- **Backend Audit (`models.py`, `routers/audit.py`, `main.py`)**: Added `audit_logs` table and `GET /api/audit/` (`admin`-only); hooked `log_audit()` into `pos.py`, `purchase_orders.py`, `settings.py`, and `auth.py`.
- **Frontend (`AuditLogs.jsx`, `POS.jsx`, `index.css`, `App.jsx`, `Sidebar.jsx`)**: Added Admin-only Audit Trail page (`/audit`), searchable Tap-to-Add product cards in POS, and single-column grid stacking on `<= 768px` (preserving `#thermal-receipt-printable`).

### P2-7: Capacitor Android Studio Project & Server Switcher (23 Dec 2026)
- **Capacitor Setup (`capacitor.config.json`, `project/frontend/android/`)**: Installed `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`; initialized `com.nexuserp.app` (`cleartext: true` for local shop Wi-Fi HTTP).
- **Dynamic Server Switcher (`axios.js`, `Login.jsx`)**: Added `localStorage` server override (`Cloud (Render)` vs `Localhost` / custom shop PC IP) so the APK runs both on cloud and offline local Wi-Fi.
- **Backend CORS (`main.py`)**: Added `http://localhost`, `https://localhost`, and `capacitor://localhost` to `origins`.
- **UI Polish (`POS.jsx`, `Sidebar.jsx`)**: Upgraded POS to 3×10 visual product matrix with 30 product icons (`public/products/`), and fixed `padding`/`paddingLeft` React style warning in `Sidebar.jsx`.

---

## 4. Verification & Demo Checklist (Phase 2)
- [x] POS `Cash` / `Card` / `UPI QR` checkout flow implemented & build-verified
- [x] Thermal receipt shows payment method & status
- [x] Backend runs cleanly against both SQLite (local) and PostgreSQL (Neon — seeded with 30 products & 18,386 bills)
- [x] Deployed Frontend (Vercel) communicates with deployed Backend (Render Free) — *verified via live login & `/api/health`*
- [x] PWA builds cleanly with `manifest.webmanifest` and `sw.js` (ready for Desktop & Mobile Chrome install)
- [x] `test_all_modules.py` passed 6/6 integration checks (after P2-5)

---

## 5. Final Report Preparation Notes
- **Section Mapping**:
  - *System Architecture Update*: Dual-mode DB (`SQLite` dev / `PostgreSQL` prod) + Cloud deployment diagram.
  - *POS Enhancement*: Dynamic `upi://pay` QR generation & cashier verification workflow.
  - *Cross-Platform Accessibility*: PWA architecture enabling desktop/mobile installation from a single React codebase.
