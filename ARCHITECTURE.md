# Bangla Voice Calc (`bangla-cal`) — MVC & PWA Architecture

**Status:** Active / Deployed  
**Repository:** `polymath-main/bangla-cal` (`main`)  
**Cache / PWA Version:** `v18` (`bangla-cal-pwa-v18`)

---

## 1. Architectural Overview (MVC)

```text
bangla-voice-calc-js/public/
├── index.html                   # Single-page shell (3 views: Calculator, Client, Analysis)
├── manifest.webmanifest         # Chrome PWA manifest (standalone, bn, #0f141c)
├── sw.js                        # Network-first Service Worker with offline fallback (v18)
├── icons/                       # icon.svg, icon-192.png, icon-512.png
├── css/
│   └── style.css                # Matte dark slate design system, inline boxed layout
└── js/
    ├── app.js                   # Main coordinator & view/mode router
    ├── client-controller.js     # Client CRUD, tagging, date-based deeds & manual expenses
    ├── analysis-controller.js   # Cross-client KPIs, bar charts & date-wise reporting
    ├── memo-export.js           # High-DPI Canvas PNG & print-ready PDF memo generator
    ├── formatter.js             # en-IN / bn-BD currency formatting & memo text
    ├── parser.js                # Bangla voice transcript -> variable extraction
    ├── normalizer.js            # Bangla/English digit & token normalization
    ├── engine.js                # Generic profile rule evaluator
    ├── ttm-engine.js            # Statutory TTM ruleset (6 deed profiles + bank fees)
    ├── data.js                  # Preset profiles & custom profile persistence (localStorage)
    ├── db.js                    # Legacy calculation history store (IndexedDB `history`)
    ├── whisper-engine.js        # Offline Whisper (WebGPU/WASM) speech engine
    ├── whisper-worker.js        # Web Worker for Whisper inference
    └── models/                  # Core IndexedDB v3 Model Layer
        ├── index.js             # Barrel export
        ├── db.js                # `BANGLA_CAL_DB` v3 schema & UUID/date helpers
        ├── client-model.js      # Client entity CRUD + defaultKhoroch + cascade delete
        ├── deed-model.js        # Deed entity, calculation (raw + khoroch, no bank fee) & queries
        └── expense-model.js     # Date-based manual & deed expenses CRUD
```

---

## 2. Data Model (`BANGLA_CAL_DB` — IndexedDB v3)

| Object Store | Key Path | Indexes | Responsibility |
| :--- | :--- | :--- | :--- |
| `history` | `id` (autoIncrement) | — | Latest 15 calculator runs (manual or voice) for one-tap restore. |
| `clients` | `clientId` | `name`, `updatedAt` | Client profiles (`name`, `phone`, `nid`, `address`, `defaultKhoroch`). |
| `deeds` | `deedId` | `clientId`, `status`, `createdAt` | Multi-deed records tagged to clients (`deedValue`, `stampAttached`, `extraExpense`, `date`, `status`). |
| `calculations` | `calcId` | `deedId`, `clientId` | Calculation snapshots per deed (`rawTotal`, `bankFeeTotal = 0`, `extraExpense`, `grandTotal`). |
| `expenses` | `expenseId` | `clientId`, `date`, `createdAt` | Date-based standalone manual expenses (`MANUAL`) and deed expenses (`DEED_KHOROCH`). |

---

## 3. Financial Separation Invariant

* **Calculator View (Client-facing statutory memo):** Shows **Raw Value (`মূল`) → Bank Fee (`+ ব্যাংক ফি`) → Total with Fee (`ফি সহ`)** across breakdown rows and exported PNG/PDF/WhatsApp memos.
* **Client Dashboard & Analysis View (Internal ledger):** Explicitly excludes bank fees (`bankFeeTotal = 0`). Totals aggregate only **Raw Total (`দলিলের র হিসাব`) + Deed Khoroch (`দলিল খরচ`) + Manual Expenses (`ম্যানুয়াল খরচ`) = Grand Total (`সর্বমোট`)**.

---

## 4. Verification & Invariants Checklist

* **Offline-first:** All state lives in browser IndexedDB (`BANGLA_CAL_DB` v3) + `localStorage` (custom profiles).
* **Zero-default entry:** Calculator opens clean with empty inputs and Manual mode selected by default.
* **Asset versioning:** `index.html` query strings (`?v=18`) and `sw.js` (`CACHE_NAME = 'bangla-cal-pwa-v18'`) are kept in lockstep.
* **Bangla typography:** `Noto Sans Bengali` with `font-synthesis: none` and `tabular-nums` for aligned numeric boxing.
