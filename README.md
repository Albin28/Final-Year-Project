# NexusERP — AI-Based Inventory & Sales Forecasting ERP

A lightweight, full-stack ERP for small retail and grocery businesses combining **Point-of-Sale (POS)**, **Inventory Control**, **Closed-Loop Purchase Orders**, and an **Automated Multi-Model AI Forecasting Engine**.

> **Academic Context**: B.Tech Final Year Capstone Project (Department of Computer Science & Engineering)

---

## Key Features

### Phase 1 — Core ERP & AI Forecasting
- **Multi-Model Forecasting Tournament**: Compares Facebook Prophet, Holt-Winters, Simple Exponential Smoothing (SES), Random Forest, and Gradient Boosting per SKU; selects the lowest-error winner and caches 30-day forecasts (`forecast_cache.json`).
- **Syntetos-Boylan Classification (SBC)**: Categorizes SKUs into *Smooth / Regular*, *Erratic*, *Intermittent*, and *Lumpy* regimes using $ADI$ and $CV^2$.
- **Explainable AI (XAI) & Anomaly Detection**: Feature importance breakdown, ABC-XYZ portfolio matrix, and Isolation Forest spike detection.
- **Closed-Loop Purchase Orders**: Converts $(s, S)$ reorder recommendations into POs (`Generated` ➔ `Approved` ➔ `Pending Delivery` ➔ `Delivered`) with automatic stock replenishment.
- **POS & 80mm Thermal Receipts**: Real-time stock validation, inventory deduction, Excel export (`.xlsx`), and browser-printable 80mm ESC/POS receipts.
- **Continuous Accuracy Telemetry**: `prediction_tracker.py` + `scheduler.py` tracking forecast vs. realized sales.

### Phase 2 — Payments, 3-Mode RBAC, Cloud & PWA
- **POS Payment Modes & UPI QR**: Supports `Cash`, `Card`, and `UPI QR` with cashier **"Mark UPI Payment Completed"** verification and receipt payment metadata.
- **3-Mode Role-Based Access Control (RBAC)**:
  - `admin`: Financial Analytics, User/Role Management, **Admin-exclusive Store QR Upload** (`system_config`).
  - `manager`: Inventory & Stock Monitoring, **Manager-exclusive PO / Restock Approval**.
  - `cashier`: **Cashier-exclusive POS Billing & Checkout**.
- **Progressive Web App (PWA)**: Installable on Desktop and Mobile via `vite-plugin-pwa` (`manifest.webmanifest` + Workbox service worker).
- **Cloud-Ready Stack**: Dual SQLite (local) / PostgreSQL (`DATABASE_URL` on Neon.tech) + Render backend + Vercel frontend.

---

## Tech Stack
- **Backend**: FastAPI, SQLAlchemy ORM, SQLite / PostgreSQL (`psycopg[binary]`), `scikit-learn`, `statsmodels`, `prophet`, `pandas`, `openpyxl`, `APScheduler`
- **Frontend**: React 19, Vite, React Router, Axios, Recharts, `qrcode.react`, `vite-plugin-pwa`
- **Cloud Deployment**: Neon.tech (PostgreSQL) · Render (Backend API) · Vercel (Frontend PWA)

---

## Demo Credentials
| Role | Username | Password | Exclusive Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Store QR Upload, User/Role Management, Financial Analytics |
| **Manager** | `manager` | `manager123` | Inventory Control, Purchase Order & Restock Approvals |
| **Cashier** | `cashier` | `cashier123` | POS Checkout, UPI QR Confirmation, Thermal Receipts |

---

## Local Setup & Execution

### 1. Backend (`project/backend`)
```powershell
cd project/backend
..\..\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```
API docs: `http://127.0.0.1:8000/docs` · Health check: `http://127.0.0.1:8000/api/health`

### 2. Frontend (`project/frontend`)
```powershell
cd project/frontend
npm install
npm run dev
```
App URL: `http://localhost:5173`

### 3. Integration Test Suite
```powershell
cd project/backend
..\..\.venv\Scripts\python.exe test_all_modules.py
```

---

## Project Structure
```text
├── project/
│   ├── backend/
│   │   ├── main.py                 # FastAPI app, CORS, health check, APScheduler
│   │   ├── database.py             # Dual SQLite / PostgreSQL engine & migrations
│   │   ├── models.py               # SQLAlchemy ORM models
│   │   ├── schemas.py              # Pydantic request/response schemas
│   │   ├── forecasting_engine.py   # Multi-model tournament, SBC, XAI, (s, S)
│   │   ├── prediction_tracker.py   # Forecast vs. actuals telemetry
│   │   └── routers/                # auth, inventory, pos, purchase_orders, forecasting, settings
│   ├── frontend/
│   │   ├── src/pages/admin/        # Accounts, FinancialAnalytics, QRSettings
│   │   ├── src/pages/manager/      # Inventory, PurchaseOrders
│   │   ├── src/pages/cashier/      # POS, Invoice
│   │   └── src/pages/shared/       # Dashboard, Login, Register
│   └── nexuserp.db                 # Local SQLite database
├── dataset/                        # Top-30 FMCG retail dataset & exports
└── project_HQ/                     # Phase 1 & Phase 2 engineering documentation
```
