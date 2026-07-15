# KnowledgeHub AI 🧠

An AI-powered knowledge management platform. Upload documents, search semantically, chat with AI using RAG, and generate summaries.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Tailwind CSS v3 + Vite 5 |
| Backend | FastAPI + SQLAlchemy (async) + SQLite |
| Vector DB | ChromaDB |
| Embeddings | sentence-transformers (all-MiniLM-L6-v2) |
| LLM | Google Gemini 1.5 Flash |
| Auth | JWT + bcrypt |

---

## Prerequisites

- Python 3.11+
- Node.js 18+ (tested with v20.15.0)
- A free [Google Gemini API key](https://aistudio.google.com/)

---

## Setup

### 1. Backend

```bash
cd backend

# Copy and configure environment
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY

# Install dependencies
pip install -r requirements.txt

# Start the backend server
uvicorn app.main:app --reload --port 8000
```

The backend will be available at: http://localhost:8000  
API docs (Swagger): http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The frontend will be available at: http://localhost:5173

---

## Features

- ✅ **Authentication** — Register, Login, JWT-based sessions
- ✅ **Document Upload** — PDF and TXT support with drag-and-drop
- ✅ **AI Processing Pipeline** — Extract → Clean → Chunk → Embed → Store
- ✅ **AI Chat with RAG** — Ask questions, get answers cited from your documents
- ✅ **Semantic Search** — Natural language search across all documents
- ✅ **Document Summaries** — Short, Detailed, Bullet Point, Key Concepts
- ✅ **Profile Management** — Edit profile, change password, delete account
- ✅ **Beautiful Dark UI** — Glassmorphism, gradients, micro-animations

---

## Project Structure

```
knowledgehub-ai/
├── backend/
│   ├── app/
│   │   ├── ai/              # LLM, RAG, embedding, chunking
│   │   ├── api/v1/          # FastAPI route handlers
│   │   ├── core/            # Config, security, exceptions
│   │   ├── database/        # SQLAlchemy engine & session
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── services/        # Business logic layer
│   │   ├── vectorstore/     # ChromaDB client & vector ops
│   │   ├── utils/           # File helpers
│   │   └── main.py          # FastAPI app entry point
│   ├── uploads/             # Uploaded files (auto-created)
│   ├── chroma_data/         # Vector DB persistence (auto-created)
│   ├── .env                 # Environment variables
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── api/             # Axios client + typed API functions
    │   ├── components/      # Reusable UI + layout components
    │   ├── context/         # Auth + Toast context providers
    │   ├── pages/           # Dashboard, Documents, Chat, Search, Profile
    │   └── types/           # TypeScript interfaces
    ├── tailwind.config.js
    └── package.json
```

---

## Environment Variables (backend/.env)

| Variable | Description | Default |
|---|---|---|
| `SECRET_KEY` | JWT signing secret | change this! |
| `GEMINI_API_KEY` | Google Gemini API key | required |
| `DATABASE_URL` | SQLite connection string | `sqlite+aiosqlite:///./knowledgehub.db` |
| `UPLOAD_DIR` | File upload directory | `./uploads` |
| `CHROMA_PERSIST_DIR` | ChromaDB storage path | `./chroma_data` |
