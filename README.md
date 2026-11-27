# Classico & LearnTrack AI — Full Stack System

A production technical training & curriculum hub built with an unchanged **React + Vite** frontend and a dedicated **Python FastAPI** backend powered by **Supabase PostgreSQL**, **Supabase Auth**, and **Supabase Storage**, ready for **Vercel** serverless deployment.

---

## 1. System Architecture

```text
┌────────────────────────────────────────────────────────┐
│             React + Vite Frontend (SPA)                │
│    - Subject & Topic Curriculum Dashboard              │
│    - Multi-Tier Reference Video Hub (YouTube)          │
│    - Class Flow Notes & Split-Screen Video Player      │
│    - LearnTrack AI: Daily Logs, Short Notes & Revision │
│    - Interactive Monaco Code Compiler (Judge0)         │
│    - Pam Beesley AI Mock Interview Modal               │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP / JSON API (/api/v1)
                           ▼
┌────────────────────────────────────────────────────────┐
│              Python FastAPI Backend                    │
│    - Serverless entrypoint: api/index.py (Vercel)      │
│    - API Router & Endpoints: backend/app/routes/       │
│    - Pydantic v2 Request/Response Validation           │
│    - Supabase Auth JWT Token & Admin Verification      │
│    - Remote Execution Engine (Judge0) & Pam AI Proxy   │
└──────────────────────────┬─────────────────────────────┘
                           │
       ┌───────────────────┴───────────────────┐
       ▼                                       ▼
┌──────────────────────────────┐  ┌──────────────────────────────┐
│  Supabase PostgreSQL DB      │  │    Supabase Storage          │
│  - subjects & trainers       │  │    - 'trainers' bucket       │
│  - topics & video_references │  │    - 'lt-attachments' bucket │
│  - lt_journeys & daily_logs  │  └──────────────────────────────┘
│  - lt_short_notes & snippets │
│  - lt_attachments            │
└──────────────────────────────┘
```

---

## 2. Directory Structure

```text
class_rec/
│
├── api/
│   └── index.py                     # Vercel serverless Python entrypoint
│
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                  # FastAPI app with CORS & router includes
│   │   ├── core/
│   │   │   ├── config.py            # Pydantic BaseSettings & configuration
│   │   │   ├── security.py          # Supabase JWT & admin scope checks
│   │   │   └── exceptions.py        # Centralized error handlers
│   │   ├── database/
│   │   │   ├── supabase.py          # Supabase client singleton
│   │   │   └── dependencies.py      # FastAPI database dependencies
│   │   ├── schemas/
│   │   │   ├── common.py            # Standard response envelopes
│   │   │   ├── subjects.py          # Pydantic schemas for subjects & trainers
│   │   │   ├── topics.py            # Schemas for topics & video references
│   │   │   ├── learntrack.py        # Schemas for journeys, logs, notes, code
│   │   │   └── ai.py                # Schemas for code execution & Pam interview
│   │   ├── routes/
│   │   │   ├── auth.py              # Login, token validation & profile endpoints
│   │   │   ├── subjects.py          # Subject & Trainer CRUD endpoints
│   │   │   ├── topics.py            # Topic & Video Reference endpoints
│   │   │   ├── learntrack.py        # Journey & Daily Log endpoints
│   │   │   ├── storage.py           # Supabase Storage upload endpoints
│   │   │   ├── code_runner.py       # Judge0 remote compilation endpoint
│   │   │   └── ai_interview.py      # Pam Beesley interactive interview endpoint
│   │   └── services/
│   │       ├── compiler_service.py  # Judge0 execution runner
│   │       └── pam_ai_service.py    # Pam Beesley prompt & query service
│   ├── requirements.txt             # Python backend dependencies
│   └── tests/
│       └── test_api.py              # Pytest backend validation suite
│
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql   # SQL migration schema with RLS policies
│
├── src/                             # Original React Frontend (Preserved)
│   ├── components/                  # UI components (Unchanged)
│   ├── lib/
│   │   ├── api.js                   # Client adapter for FastAPI backend
│   │   ├── insforge.js              # Curriculum data access layer
│   │   └── learntrack.js            # LearnTrack data access layer
│   └── App.jsx                      # Main React application
│
├── vercel.json                      # Vercel deployment configuration
├── .env.example                     # Environment variables template
└── package.json                     # Frontend build configuration
```

---

## 3. Database Setup (Supabase PostgreSQL)

1. Open your [Supabase Dashboard](https://supabase.com).
2. Go to the **SQL Editor** tab.
3. Paste and execute the contents of [`supabase/migrations/001_initial_schema.sql`](file:///c:/Users/santh/class_rec/supabase/migrations/001_initial_schema.sql).
4. Go to **Storage** and ensure the following two public buckets are created:
   * **`trainers`** (for avatars and trainer images)
   * **`lt-attachments`** (for file attachments uploaded to daily logs)

---

## 4. Environment Variables Configuration

Copy `.env.example` to `.env` and fill in your Supabase project credentials:

```bash
cp .env.example .env
```

| Variable | Description |
| :--- | :--- |
| `SUPABASE_URL` | Your Supabase project URL (`https://xyz.supabase.co`) |
| `SUPABASE_ANON_KEY` | Public Supabase anonymous API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged Supabase service role key (backend only) |
| `SUPABASE_JWT_SECRET` | Supabase JWT Secret for token verification |
| `AUTHORIZED_ADMIN_EMAIL` | Single authorized admin (`santhoshthiruganasekaran@gmail.com`) |
| `VITE_API_BASE_URL` | Base API path (default `/api/v1`) |
| `OPENAI_API_KEY` | (Optional) Key for Pam Beesley interview LLM fallback |

---

## 5. Local Development

### Run the FastAPI Backend:

```bash
# 1. Install dependencies
pip install -r backend/requirements.txt

# 2. Start FastAPI development server
uvicorn backend.app.main:app --reload --port 8000
```

* Interactive OpenAPI Swagger documentation is available at:
  `http://localhost:8000/api/v1/docs`

### Run Backend Automated Tests:

```bash
python -m pytest backend/tests/test_api.py -v
```

### Run the Frontend:

```bash
# 1. Install frontend dependencies
npm install

# 2. Start Vite dev server
npm run dev
```

---

## 6. Vercel Deployment

1. Push your repository to **GitHub**.
2. Go to [Vercel](https://vercel.com) and click **Add New Project**.
3. Import your GitHub repository.
4. Set the following **Environment Variables** in the Vercel Project Settings:
   * `SUPABASE_URL`
   * `SUPABASE_ANON_KEY`
   * `SUPABASE_SERVICE_ROLE_KEY`
   * `SUPABASE_JWT_SECRET`
   * `AUTHORIZED_ADMIN_EMAIL`
5. Click **Deploy**. Vercel will automatically detect `vercel.json`, deploy the Python backend at `/api/...`, and serve the static Vite frontend at the root.
