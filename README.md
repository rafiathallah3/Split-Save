# SplitSave — Smart Bill Splitting & Savings Tracker

**Course:** CAK3EAB3 Distributed and Cloud Computing — Assignment 11 (Group 3, IF-48-INT)  
**Stack:** React (Vite) Frontend + Node.js/Express REST HTTP Backend + SQLite (`node:sqlite`)

## Features Implemented
1. **Dashboard** — Live KPI summary cards (*You Are Owed*, *You Owe*, *Total Saved*), Unpaid Debts with one-click Pay, Savings Progress bars, and Recent Bills.
2. **Bills & Simulated OCR Split** — Full Bill CRUD, search bar, and New Bill modal with simulated OCR (`POST /api/bills/ocr`) that extracts merchant & total and auto-generates/recalculates debts across selected participants.
3. **Debts Tracker** — Filter by status (`All`, `Unpaid`, `Paid`) and member, toggle `Mark Paid` / `Mark Unpaid`, delete debts, and live `TOTAL UNPAID` banner.
4. **Goals & Deposits** — Goal CRUD cards with inline Deposit CRUD and automatic recalculation of saved balance and progress percentage.
5. **Users Management** — Full User CRUD table paired with Add/Edit User form and top-bar active user switcher.

## HTTP API Endpoints
- `GET /api/health`
- `GET /api/dashboard?userId=1`
- `GET / POST /api/users`, `PUT / DELETE /api/users/:id`
- `GET / POST /api/bills`, `PUT / DELETE /api/bills/:id`, `POST /api/bills/ocr`
- `GET /api/debts?status=ALL|UNPAID|PAID&userId=...`, `PATCH / DELETE /api/debts/:id`
- `GET / POST /api/goals`, `PUT / DELETE /api/goals/:id`
- `POST /api/goals/:goalId/deposits`, `PUT / DELETE /api/deposits/:id`

## Running Locally

### 1. Start the Backend (HTTP on port 4000)
```bash
cd backend
npm install
npm start
```

### 2. Start the Frontend (Vite on port 5173, proxies `/api` to `http://localhost:4000`)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
