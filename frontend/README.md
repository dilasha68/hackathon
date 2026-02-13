# SajiloSewa React Frontend

This folder contains the copied VoiceNepal UI that now talks to the local Flask RAG API running out of the repository root.

## Prerequisites

- Node.js 18+ and npm available on `PATH`
- Backend running: `venv\Scripts\activate && python app.py` (listens on `http://127.0.0.1:5000`)

## Local development

```powershell
cd frontend
npm install
npm run dev
```

The Vite dev server defaults to `http://localhost:5173/`. All requests are sent to whatever `VITE_API_URL` is set to (defaults to `http://127.0.0.1:5000` in `.env`).

> For production builds use `npm run build` and host the generated files under `frontend/dist`.

## Environment

- `frontend/.env` &rarr; `VITE_API_URL=http://127.0.0.1:5000`

Update this value if you deploy the Flask API elsewhere.
