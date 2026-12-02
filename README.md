# Bakery Management System

The project is split into two independent applications:

- `frontend/` — Next.js user interface and its App Router API routes.
- `backend/` — Express API server and its JSON database.

## Run locally

Install dependencies in each application once:

```bash
cd frontend
npm install
npm run dev
```

In a second terminal:

```bash
cd backend
npm install
npm run dev
```

The frontend runs on `http://localhost:3000`; the Express backend runs on
`http://localhost:5000`.
