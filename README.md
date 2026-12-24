# NexusAI — Enterprise Knowledge Intelligence Platform

A multi-tenant RAG (Retrieval-Augmented Generation) platform where teams upload PDFs, ask natural-language questions, and receive grounded answers with clickable inline citations — protected by company isolation, role-based access control, pgvector semantic caching, and an admin audit log.

---

## Key Features

- **Multi-Tenant Security & RBAC:** JWT authentication (`PyJWT` + `bcrypt`), company-level data isolation (`company_id`), customizable roles (`admin`, `manager`, `support`, `finance`, `member`), and a live **Roles & Permissions** toggle matrix.
- **Department & Role-Scoped Retrieval:** Documents carry `department` and `allowed_roles` metadata; `/search` and `/ask` filter chunks by user permissions, department, and date range.
- **Local Embeddings & Vector Search:** PDFs are extracted (`pypdf`), chunked with sentence-aware overlap, embedded locally using `BAAI/bge-small-en-v1.5` (`fastembed`, 384 dimensions), and indexed in PostgreSQL + `pgvector`.
- **Grounded Answers with Citations:** Gemini (`google-genai`) answers strictly from retrieved passages with clickable inline `[1]`, `[2]` citations, confidence scoring, and transient-error retry backoff.
- **Multi-Tenant Semantic Caching:** Query embeddings are matched against previous company-, role-, and filter-scoped answers in `pgvector` (similarity threshold `>= 0.84`, 24h TTL) and automatically invalidated on new document uploads.
- **Audit Logging & Governance:** Every document upload, live LLM query, cache hit, and role change is recorded in `audit_logs` and surfaced in an admin-only console.
- **Modern Web UI:** React + Vite + Tailwind CSS interface inspired by Mobbin and Glean, featuring an animated pre-login landing page, light/dark mode, 2-column answer + metrics inspector, Answer History, and Knowledge Base management.

---

## System Architecture

![NexusAI System Architecture](docs/images/system-architecture.jpg)

---

## How RAG & Semantic Caching Work

![How Retrieval-Augmented Generation (RAG) & Semantic Caching Work in NexusAI](docs/images/rag-pipeline.jpg)

---

## Vector Semantic Search

![Vector Semantic Search in Embedding Space](docs/images/vector-search.jpg)

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Lucide Icons (Vercel) |
| **Backend** | FastAPI, SQLAlchemy 2, Pydantic Settings, Uvicorn (Render) |
| **Database & Vectors** | PostgreSQL + `pgvector` (`Vector(384)`), `psycopg` (Neon / Docker) |
| **AI & Embeddings** | `fastembed` (`BAAI/bge-small-en-v1.5`), `google-genai` |
| **Auth & Security** | `PyJWT` (HS256), `bcrypt`, OAuth2 Password Bearer |

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a new company and admin user |
| `POST` | `/auth/login` | Public | Obtain JWT bearer token |
| `GET` | `/auth/me` | Authenticated | Get current user and company info |
| `GET` | `/auth/users` | Admin | List users in the admin's company |
| `POST` | `/auth/users` | Admin | Create a user with an assigned role |
| `PATCH` | `/auth/users/{user_id}` | Admin | Reassign a user's role |
| `GET` | `/roles` | Admin | List company roles and permission flags |
| `POST` | `/roles` | Admin | Create a custom role |
| `PATCH` | `/roles/{role_id}` | Admin | Toggle role permissions |
| `GET` | `/documents` | Authenticated | List documents visible to the current user |
| `POST` | `/documents/upload` | Admin | Upload & index a PDF (`all`, `admin`, or `role` visibility + `department`) |
| `POST` | `/search` | Authenticated | Semantic vector search with optional `department` & `days` filters |
| `POST` | `/ask` | Authenticated | Grounded Q&A with semantic cache, filters, & citations |
| `GET` | `/audit` | Admin | View recent upload, query, and role-change audit logs |
| `GET` | `/cache/stats` | Admin | View semantic cache entries and hit counts |
| `DELETE` | `/cache` | Admin | Clear semantic cache for the admin's company |
| `GET` | `/health` | Public | Database connectivity check |

---

## Local Setup

### 1. Prerequisites
- Docker Desktop (for local PostgreSQL + `pgvector`)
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
