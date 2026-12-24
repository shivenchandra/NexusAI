# NexusAI — Enterprise Knowledge Intelligence Platform

A multi-tenant RAG (Retrieval-Augmented Generation) platform where teams upload PDFs, ask natural-language questions, and receive grounded answers with clickable inline citations — protected by company isolation, role-based access control, pgvector semantic caching, and an admin audit log.

---

## Features

- **Multi-Tenant Security & RBAC:** JWT authentication (`PyJWT` + `bcrypt`), company-level data isolation (`company_id`), and role-based document visibility (`all` vs `admin`).
- **Local Embeddings & Vector Search:** PDFs are extracted (`pypdf`), chunked with sentence-aware overlap, embedded locally using `BAAI/bge-small-en-v1.5` (`fastembed`, 384 dimensions), and indexed in PostgreSQL + `pgvector`.
- **Grounded Answers with Citations:** Gemini (`google-genai`) answers strictly from retrieved passages with inline `[1]`, `[2]` citations and transient-error retry backoff.
- **Multi-Tenant Semantic Caching:** Query embeddings are matched against previous company- and role-scoped answers in `pgvector` (configurable similarity threshold & TTL) and automatically invalidated when new documents are uploaded.
- **Audit Logging & Governance:** Every document upload, live LLM query, and cache hit is recorded in `audit_logs` and surfaced in an admin-only console.
- **Modern Web UI:** React + Vite + Tailwind CSS interface inspired by Mobbin and Glean, featuring a pre-login showcase landing page with animations, light/dark mode, clickable citation cards, PDF upload, and an admin governance dashboard.

---

## Architecture

```mermaid
flowchart LR
    UI["React + Vite UI<br/>(localhost:5173)"] -->|/api proxy| API["FastAPI Backend<br/>(127.0.0.1:8000)"]
    API -->|Auth & RBAC| PG["PostgreSQL 16 + pgvector"]
    API -->|Local Embeddings<br/>bge-small-en-v1.5| API
    API -->|Semantic Cache Lookup| PG
    API -->|Chunk Cosine Search| PG
    API -->|Cache Miss| LLM["Google Gemini API"]
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Backend** | FastAPI, SQLAlchemy 2, Pydantic Settings, Uvicorn |
| **Database & Vectors** | PostgreSQL 16, `pgvector` (`Vector(384)`), `psycopg` |
| **AI & Embeddings** | `fastembed` (`BAAI/bge-small-en-v1.5`), `google-genai` |
| **Auth & Security** | `PyJWT` (HS256), `bcrypt`, OAuth2 Password Bearer |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Lucide Icons |

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a new company and admin user |
| `POST` | `/auth/login` | Public | Obtain JWT bearer token |
| `GET` | `/auth/me` | Authenticated | Get current user and company info |
| `POST` | `/auth/users` | Admin | Add a member to the admin's company |
| `GET` | `/documents` | Authenticated | List documents visible to the current user |
| `POST` | `/documents/upload` | Admin | Upload & index a PDF (`all` or `admin` visibility) |
| `POST` | `/search` | Authenticated | Semantic vector search across visible chunks |
| `POST` | `/ask` | Authenticated | Grounded Q&A with semantic cache & citations |
| `GET` | `/audit` | Admin | View recent upload and query audit logs |
| `GET` | `/cache/stats` | Admin | View semantic cache entries and hit counts |
| `DELETE` | `/cache` | Admin | Clear semantic cache for the admin's company |
| `GET` | `/health` | Public | Database connectivity check |

---

## Local Setup

### 1. Prerequisites
- Docker Desktop (for PostgreSQL + `pgvector`)
- Python 3.12+
- Node.js 20+ & npm
- A Google Gemini API key

### 2. Environment Variables
Copy `.env.example` to `.env` in the project root and fill in your values:

```powershell
Copy-Item .env.example .env
```

Generate a `JWT_SECRET`:
```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

### 3. Start PostgreSQL (`pgvector`)
```powershell
docker compose up -d
```

### 4. Start the Backend
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
cd backend
uvicorn app.main:app --reload
```
API docs are available at **http://127.0.0.1:8000/docs**.

### 5. Start the Frontend
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**.

---

## Running Tests

```powershell
cd backend
..\venv\Scripts\python.exe -m unittest discover -s tests -v
```
