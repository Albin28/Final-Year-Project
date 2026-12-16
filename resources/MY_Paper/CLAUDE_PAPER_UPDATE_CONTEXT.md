# NexusERP — IEEE Paper Update Context & Claude Prompt (Phase 1 → Phase 2)

**Source Archive (Unmodified)**: `resources/MY_Paper/paper_2 (1).zip`  
**Document Class**: `\documentclass[onecolumn,journal,12pt]{IEEEtran}` (Single-column, 1-inch margins, `\graphicspath{{figures/}}`)  
**Updated Figures Folder**: `resources/MY_Paper/updated_figures/` (`fig_1.png` – `fig_6.png`, 300 DPI)

---

## 1. Figure Mapping & Suggested Captions

| File | Replaces / New | Topic | Suggested LaTeX Caption |
| :--- | :--- | :--- | :--- |
| `fig_1.png` | Replaces `fig_1.png` | 3-Tier + Phase 2 RBAC & Dual-DB Architecture | `NexusERP system architecture: React 19 PWA client, FastAPI RBAC and forecasting backend, and dual SQLite/PostgreSQL persistence.` (`\label{fig:arch}`) |
| `fig_2.png` | Replaces `fig_2.png` | Syntetos-Boylan Quadrant & Model Mapping *(fixes typo)* | `Syntetos-Boylan demand classification (ADI vs. CV^2) and tournament model winners across sample SKUs.` (`\label{fig:sbc}`) |
| `fig_3.png` | Replaces `fig_3.png` | Compact $(s, S)$ Reorder & Manager PO Lifecycle | `Periodic (s, S) reorder evaluation and manager-approved purchase-order replenishment workflow.` (`\label{fig:flow}`) |
| `fig_4.png` | Replaces `fig_4.png` | Compact POS Checkout & UPI QR Sequence | `POS transaction sequence covering Tap-to-Add selection, Cash/Card/UPI QR verification, ACID stock deduction, audit logging, and 80mm receipt output.` (`\label{fig:pos}`) |
| `fig_5.png` | Replaces `fig_5.png` | Updated 8-Table ER Schema | `Relational database schema of NexusERP, including Phase 2 role-based access, payment tracking, and audit_logs.` (`\label{fig:erd}`) |
| `fig_6.png` | **New Figure** | 3-Mode RBAC & Hybrid Cloud/Local PWA Deployment | `Three-mode role-based access control (Admin, Manager, Cashier) and hybrid cloud/local-edge PWA deployment.` (`\label{fig:rbac}`) |

---

## 2. Exact Phase 2 Updates Needed in `main.tex`

Keep the **single-column `IEEEtran` format** and **all Phase 1 empirical benchmarks** (54,780 records, 30 SKUs, 18.4% error reduction, Table I & Table II) intact. Update the following sections:

1. **Abstract & Scope (`\section{Project Objectives and Scope}` / `\section{Proposed System}`)**:
   - Note transition from single-user local prototype (Phase 1) to a **3-mode RBAC retail ERP** (`Admin`, `Manager`, `Cashier`) with **multi-mode POS payments (`Cash`, `Card`, `UPI QR`)**, **audit logging**, **installable PWA**, and **dual SQLite / PostgreSQL cloud readiness**.
2. **System Architecture (`\section{System Architecture}`, `fig_1.png`, add `fig_6.png`)**:
   - Mention FastAPI routers (`/api/auth`, `/api/pos`, `/api/po`, `/api/inventory`, `/api/forecasting`, `/api/settings`, `/api/audit`).
   - Mention dual persistence: SQLite (`nexuserp.db`) for local/offline counter PCs and PostgreSQL (`Neon.tech`) via `DATABASE_URL` for cloud hosting.
   - Add a short subsection or paragraph referencing `fig_6.png` for **3-Mode RBAC** and **Hybrid Cloud / Local PWA Deployment** (Vercel + Render + Neon, plus mobile slide-drawer UI & `/api/health` wake-up indicator).
3. **Database Design (`\section{Database Design}`, `fig_5.png`)**:
   - Update table count from 7 to **8 tables**: add `audit_logs` (`id`, `username`, `role`, `action`, `details`, `created_at`).
   - Note new columns: `users.role` (`admin`/`manager`/`cashier`) and `bills.payment_method`, `bills.payment_status`, `bills.payment_reference`.
   - Note `system_config` also stores Admin-uploaded Store UPI QR image (`merchant_qr_image`) and fallback `merchant_upi_id`.
4. **Point-of-Sale Module (`\section{Point-of-Sale Module}`, `fig_4.png`)**:
   - Restricted to `Cashier` role (`require_role("cashier")`).
   - Supports `Cash`, `Card`, and `UPI QR` tabs; displays Admin's uploaded QR image (with dynamic `upi://pay` fallback); requires Cashier **"Mark UPI Payment Completed"** confirmation before finalizing bill.
   - Includes searchable **Quick Tap-to-Add** product cards for mobile/touchscreens and prints payment mode/reference on the 80mm thermal receipt.
5. **Purchase-Order Management (`\section{Purchase-Order Management}`)**:
   - Note that PO generation and status transitions (`Generated` → `Approved` → `Pending Delivery` → `Delivered`) are restricted to the `Manager` role (`require_role("manager")`), with every transition recorded in `audit_logs`.
6. **Implementation & Testing (`\section{Implementation}`, `\section{Testing and Evaluation}`)**:
   - Mention `vite-plugin-pwa` (`manifest.webmanifest`, Workbox `sw.js`, custom app icon, responsive mobile slide-drawer & grid stacking).
   - Mention `GET /api/health` live backend status indicator on Login (handles free-tier cold-start visibility).
   - Mention Phase 2 verification: `test_all_modules.py` (6/6 integration checks), `vite build` PWA bundle, Neon PostgreSQL seeding (30 SKUs, 18,386 bills), and live Vercel ↔ Render ↔ Neon mobile testing.
7. **Future Improvements (`\section{Future Improvements}`)**:
   - Packaging the React PWA with **Capacitor + Android Studio** into a distributable `NexusERP.apk` that connects to a local shop PC (`Launch_NexusERP.bat`) over Wi-Fi for 100% offline small-business use while retaining the full Python ML engine.

---

## 3. Ready-to-Use Prompt for Claude

Copy and paste the prompt below into Claude along with your updated `.zip` (containing `main.tex` and the new `fig_1.png`–`fig_6.png` from `resources/MY_Paper/updated_figures/`) and this `.md` file:

> **Prompt for Claude:**
>
> I am attaching my IEEE-style single-column LaTeX paper (`paper_2.zip` containing `main.tex` and updated figures `fig_1.png` through `fig_6.png`) along with `CLAUDE_PAPER_UPDATE_CONTEXT.md`.
>
> Please update `main.tex` to incorporate all Phase 2 features and the redesigned figures (`fig_1.png`–`fig_6.png`) while strictly following these rules:
> 1. **Preserve the exact document format**: Keep `\documentclass[onecolumn,journal,12pt]{IEEEtran}`, 1-inch margins, existing section structure, academic tone, and all Phase 1 empirical benchmarks/tables (Tables I and II) unchanged.
> 2. **Update figure references & captions**: Match `fig_1.png`–`fig_5.png` to their updated captions in `CLAUDE_PAPER_UPDATE_CONTEXT.md`, and integrate the new `fig_6.png` (`\label{fig:rbac}`) in the System Architecture / RBAC & Deployment section.
> 3. **Add Phase 2 content concisely**: Integrate 3-Mode RBAC (`Admin`, `Manager`, `Cashier`), `audit_logs`, multi-mode POS payments (`Cash`, `Card`, `UPI QR` + Admin QR upload + Tap-to-Add), dual SQLite/PostgreSQL persistence, and PWA/cloud deployment (`Vercel`, `Render`, `Neon`) + future Capacitor `.apk` local shop mode—without inflating the paper or sounding promotional.
> 4. **Output**: Provide the complete updated `main.tex` ready to compile in Overleaf with zero LaTeX errors.
