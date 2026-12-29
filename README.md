# Pleroma MVP

AI-native outcome delivery platform built with **Next.js**, **TypeScript**, and **Supabase / PostgreSQL**.

## Local Setup

### Prerequisites
- **Node.js 20+ LTS** (includes `npm`)
- Optional for production persistence/auth: a **Supabase** project

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
- **Local Demo Mode (fastest start):** Leave `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` blank. Pleroma will run in clearly labeled **Local Demo Mode** using `.pleroma-local-db.json` with quick-login buttons for a Demo Customer and Demo Founder.
- **Supabase Mode:** Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`, then apply the SQL migration in `supabase/migrations/0001_initial_schema.sql` in your Supabase SQL Editor.

### 3. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`.

### 4. Typecheck & Build
```bash
npm run typecheck
npm run build
```

## Key Routes
- `/` — Landing page
- `/login` & `/signup` — Authentication
- `/app` — Customer Workspace (request composer, requests list, notifications)
- `/app/requests/[id]` — Conversational request thread, clarification, proposal/approval gate, verification & deliverable
- `/app/responsibilities` — Ongoing responsibilities manager
- `/founder` — Founder Console (escalation inbox, requests overview, audit log)
