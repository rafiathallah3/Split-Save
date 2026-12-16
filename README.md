# SplitSave — Smart Bill Splitting & Savings Tracker

**Course:** CAK3EAB3 Distributed and Cloud Computing — Assignment 13 (Group 3, IF-48-INT)  
**Repository:** https://github.com/rafiathallah3/Split-Save  
**Stack:** React (Vite) Frontend + Node.js/Express REST HTTP Backend + SQLite (`node:sqlite`)

---

## Twelve-Factor App Principles Implemented

### 1. Codebase (Factor I)
- **Single repository tracked in Git:** Both `backend/` and `frontend/` live in one version-controlled GitHub repository (`https://github.com/rafiathallah3/Split-Save`).
- **Multi-deploy tracking:** Uses `main` (production-ready release branch), `development` (integration/dev branch), and annotated release tags (`v1.1.0`) so multiple environments deploy from the same codebase without duplicating source trees.
- **Clean `.gitignore`:** Excludes `node_modules/`, `dist/`, runtime SQLite files (`*.db`, `backend/data/`), and private local env overrides (`.env`, `.env.local`, `.env.*.local`).

### 2. Dependencies (Factor II)
- **Explicit declaration:** Root npm workspace manifest (`package.json`) manages `backend/package.json` (`express`, `cors`, `multer`, `dotenv`) and `frontend/package.json` (`react`, `react-dom`, `lucide-react`, `vite`, `@vitejs/plugin-react`).
- **Runtime & version isolation:** Declares `"engines": { "node": ">=22.5.0", "npm": ">=10.0.0" }` and locks the full dependency tree in `package-lock.json` for deterministic installs via `npm ci`.

### 3. Config — Development Configuration (Factor III)
- **Strict separation of config from code:** All environment-dependent settings (ports, hosts, database path, CORS origins, upload limits, demo seeding, log level, API URL, dev proxy, currency formatting) are externalized from source code.
- **Centralized validation:** `backend/config.js` loads environment files via `dotenv` with strict precedence (shell env vars > `.env.local` > `.env` > `.env.<NODE_ENV>`) and fails fast on invalid values. `frontend/vite.config.js` uses `loadEnv(mode, ...)` and `frontend/src/config.js` exposes validated `import.meta.env` settings.
- **Safe defaults:** Non-secret development defaults are committed in `.env.development` and documented in `.env.example`, while private `.env` / `.env.local` overrides are gitignored.

---

## Configuration Reference

### Backend (`backend/.env.example` / `backend/.env.development`)

| Variable | Default (Dev) | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Runtime environment (`development`, `staging`, `production`, `test`) |
| `APP_NAME` | `splitsave-backend` | Service name reported in logs and `/api/health` |
| `HOST` | `127.0.0.1` | Network interface to bind the HTTP server |
| `PORT` | `4000` | HTTP listening port (`1–65535`) |
| `DATABASE_PATH` | `./data/splitsave.dev.db` | SQLite database file path (or `:memory:`) |
| `SEED_DEMO_DATA` | `true` | Auto-seed demo records when database is empty |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed CORS origin(s) (comma-separated or `*`) |
| `UPLOAD_MAX_SIZE_MB` | `5` | Maximum receipt upload size in MB |
| `LOG_LEVEL` | `debug` | Logging verbosity (`debug`, `info`, `warn`, `error`) |

### Frontend (`frontend/.env.example` / `frontend/.env.development`)

| Variable | Default (Dev) | Description |
| :--- | :--- | :--- |
| `VITE_APP_NAME` | `SplitSave` | Application title shown in the navbar |
| `VITE_APP_ENV` | `development` | Active frontend environment (shows `DEV` badge in dev) |
| `VITE_API_BASE_URL` | `/api` | Base URL for backend API requests |
| `VITE_API_PROXY_TARGET` | `http://127.0.0.1:4000` | Vite dev server proxy target for `/api` |
| `VITE_DEV_PORT` | `5173` | Vite development server port |
| `VITE_CURRENCY_SYMBOL` | `Rp` | Currency prefix used in `formatRp()` |
| `VITE_CURRENCY_LOCALE` | `id-ID` | Number formatting locale |

---

## Running Locally (Reproducible Setup)

### 1. Install all dependencies deterministically
```bash
npm ci
```

### 2. Verify development configuration
```bash
npm run verify:config
```

### 3. Start Backend & Frontend
```bash
# Terminal 1 — Backend (http://127.0.0.1:4000)
npm run dev:backend

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev:frontend
```

### 4. Override config without changing code
```bash
NODE_ENV=staging PORT=4100 SEED_DEMO_DATA=false npm run start:backend
```

---

## HTTP API Endpoints
- `GET /api/health`
- `GET /api/dashboard?userId=1`
- `GET / POST /api/users`, `PUT / DELETE /api/users/:id`
- `GET / POST /api/bills`, `PUT / DELETE /api/bills/:id`, `POST /api/bills/ocr`
- `GET /api/debts?status=ALL|UNPAID|PAID&userId=...`, `PATCH / DELETE /api/debts/:id`
- `GET / POST /api/goals`, `PUT / DELETE /api/goals/:id`
- `POST /api/goals/:goalId/deposits`, `PUT / DELETE /api/deposits/:id`
