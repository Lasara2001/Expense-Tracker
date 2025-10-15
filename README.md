# Expense Tracker Web App

A full-stack Expense Tracker built with React (frontend) and Node.js + MySQL (backend).

## Features
- Add, edit, delete expenses
- Category management (add/update/delete)
- Monthly and category summaries with charts (Recharts)
- Month picker and quick month navigation
- Robust backend with MySQL schema auto-setup (and in-memory fallback if DB fails)

## Project Structure
```
backend/
  db.js           # MySQL schema + seed, connection pool
  server.js       # Express API (expenses, categories, summaries)
  package.json
frontend/
  src/            # React app
  package.json
  .env            # React API base URL (development)
```

## Prerequisites
- Node.js 18+
- npm 8+
- MySQL server running locally (default user: `root`, no password)

If your MySQL credentials differ, edit `backend/db.js` accordingly.

## Quick Start (Windows PowerShell)

1) Install dependencies

```powershell
cd "D:\Expense Tracker\backend"; npm install
cd "D:\Expense Tracker\frontend"; npm install
```

2) Configure frontend API URL

Edit `frontend/.env` (already set by default):
```
REACT_APP_API_URL=http://localhost:5000/api
```

3) Start backend

```powershell
cd "D:\Expense Tracker\backend"; npm start
```
- Server starts on port 5000 (will try 5001+ if busy)
- Health checks:
```powershell
Invoke-WebRequest -Uri http://localhost:5000/api/health
Invoke-WebRequest -Uri http://localhost:5000/api/health/db
```

4) Start frontend (in a new terminal)

```powershell
cd "D:\Expense Tracker\frontend"; npm start
```
- If port 3000 is busy, accept the prompt to use another port (e.g., 3001)
- Open the printed URL (e.g., http://localhost:3001)

## Environment
- `frontend/.env` controls axios base URL for the React app
- `backend/.env` optional; current defaults are in code

## API Overview
Base URL: `http://localhost:5000/api`

- GET `/categories`
- POST `/categories` { name, color }
- PUT `/categories/:id` { name, color }
- DELETE `/categories/:id`

- GET `/expenses?month=MM&year=YYYY`
- POST `/expenses` { amount, description, category_id, expense_date }
- PUT `/expenses/:id` { amount, description, category_id, expense_date }
- DELETE `/expenses/:id`

- GET `/summary/monthly?year=YYYY`
- GET `/summary/categories?month=MM&year=YYYY`

## Common issues & fixes

- Frontend shows no data
  - Verify backend base URL in `frontend/.env` → `http://localhost:5000/api`
  - Restart the React dev server after changing `.env`

- CORS / Network errors
  - Check backend console for the port it picked (5000+). Update `frontend/.env` accordingly.

- MySQL connection errors
  - Ensure MySQL is running and `backend/db.js` credentials match
  - The backend will fall back to in-memory storage if the DB setup fails (you’ll see logs)

- PowerShell command chaining
  - Use `;` to chain commands (not `&&`)

## Scripts
Backend:
- `npm start` – start Express
- `npm run dev` – start with nodemon

Frontend:
- `npm start` – start React dev server
- `npm run build` – production build

## License
MIT
