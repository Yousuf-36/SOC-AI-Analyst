# 🛡️ SOC AI Analyst — AI-Powered Threat Intelligence System

A **production-grade, full-stack Security Operations Center (SOC)** platform that ingests raw security events, classifies severity using machine learning, detects anomalies, and generates AI-driven threat summaries.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     React Frontend                       │
│         (Vite + Tailwind CSS + Recharts)                 │
└──────────────────────┬──────────────────────────────────┘
                       │ REST API / JWT
┌──────────────────────▼──────────────────────────────────┐
│                   FastAPI Backend                        │
│    Auth Routes  │  Alert Routes  │  Dashboard Routes     │
│              RBAC (admin / analyst)                      │
└──────┬──────────────┬────────────────────────┬──────────┘
       │              │                         │
  ┌────▼────┐   ┌─────▼──────┐          ┌──────▼──────┐
  │PostgreSQL│   │  AI Engine  │          │   Redis     │
  │SQLAlchemy│   │RandomForest │          │  (optional) │
  │ async   │   │IsolationFrst│          └─────────────┘
  └─────────┘   │LLM Summary  │
                └─────────────┘
```

## ✨ Features

| Feature | Detail |
|---|---|
| **JWT Authentication** | HS256 tokens, configurable expiry, refresh support |
| **RBAC** | Admin and Analyst roles with least-privilege enforcement |
| **Severity Classification** | RandomForest ML model (Low / Medium / High / Critical) |
| **Anomaly Detection** | IsolationForest with configurable threshold |
| **AI Threat Summary** | OpenAI-compatible LLM with structured JSON prompting + template fallback |
| **Dashboard** | Real-time stats, area chart, severity pie, top source IPs |
| **Alert Lifecycle** | Open → Investigating → Closed with analyst notes |
| **Docker Ready** | Multi-stage builds, health checks, isolated networks |

---

## 📁 Project Structure

```
SOC AI Analyst/
├── backend/
│   ├── app/
│   │   ├── ai_engine/          # ML classifiers & LLM summarizer
│   │   ├── core/               # Config, DB, logging
│   │   ├── models/             # SQLAlchemy ORM models
│   │   ├── routes/             # FastAPI routers (auth, alerts)
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   ├── security/           # JWT, bcrypt, RBAC dependencies
│   │   ├── services/           # Business logic (alert orchestration)
│   │   └── main.py             # App entry point
│   ├── alembic/                # Database migrations
│   ├── alembic.ini
│   ├── requirements.txt
│   ├── seed.py                 # Database seeder
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/         # UI components (Sidebar, Badges, Table)
│   │   ├── context/            # Auth context
│   │   ├── pages/              # Login, Dashboard, Alerts, Detail, Ingest
│   │   ├── services/           # Axios API client
│   │   └── types/              # TypeScript types
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── ml_models/
│   └── train.py                # Training script for ML models
├── docker-compose.yml
└── .gitignore
```

---

## 🚀 Quick Start

### Option 1 — Docker Compose (Recommended)

```bash
# 1. Clone and enter the project
cd "SOC AI Analyst"

# 2. Create backend .env from template
cp backend/.env.example backend/.env

# 3. Edit backend/.env — set SECRET_KEY and optionally LLM_API_KEY
#    Generate a secure key:
#    python -c "import secrets; print(secrets.token_hex(32))"

# 4. Start all services
docker compose up -d --build

# 5. Seed the database (first run only)
docker exec soc_backend python seed.py

# 6. Open the app
#    Frontend: http://localhost:3000
#    API Docs: http://localhost:8000/api/v1/docs
```

---

### Option 2 — Local Development

#### Backend

```bash
cd backend

# Create & activate virtual environment
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Copy and configure environment
cp .env.example .env
# Edit .env — set DATABASE_URL with your local PostgreSQL credentials

# Run database migrations
alembic upgrade head

# Seed initial data
python seed.py

# (Optional) Train ML models
cd ../ml_models
python train.py --samples 5000 --output ./
# Copy generated .pkl files:
cp *.pkl ../backend/ml_models/
cd ../backend

# Start the API server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server (proxies /api → localhost:8000)
npm run dev
```

Open **http://localhost:3000**

---

## 🔐 Default Credentials

After running `seed.py`:

| Username   | Password     | Role     |
|------------|--------------|----------|
| `admin`    | `Admin123`   | Admin    |
| `analyst1` | `Analyst123` | Analyst  |
| `analyst2` | `Analyst456` | Analyst  |

---

## 🤖 AI/ML Configuration

### Enabling LLM Summaries

Set in `backend/.env`:

```env
LLM_ENABLED=true
LLM_API_KEY=sk-your-openai-key
LLM_API_BASE=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```

Any OpenAI-compatible provider works (Groq, Together, Ollama, etc.).

### Training ML Models

```bash
cd ml_models
pip install scikit-learn numpy
python train.py --samples 10000 --output ../backend/ml_models/
```

Without trained models, the system uses built-in heuristic classifiers as fallback.

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/register` | Register new user |
| `POST` | `/api/v1/auth/login` | Obtain JWT token |
| `GET`  | `/api/v1/auth/me` | Current user profile |
| `POST` | `/api/v1/alerts/` | Ingest & analyse alert |
| `GET`  | `/api/v1/alerts/` | List alerts (paginated, filtered) |
| `GET`  | `/api/v1/alerts/{id}` | Alert detail |
| `PATCH`| `/api/v1/alerts/{id}` | Update status / notes |
| `GET`  | `/api/v1/alerts/dashboard/stats` | Dashboard KPIs |
| `GET`  | `/api/v1/alerts/dashboard/severity-distribution` | Pie chart data |
| `GET`  | `/api/v1/alerts/dashboard/top-source-ips` | Top attacker IPs |
| `GET`  | `/api/v1/alerts/dashboard/alerts-over-time` | Time-series chart |

Interactive docs: **http://localhost:8000/api/v1/docs**

---

## 🔧 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `SECRET_KEY` | — | JWT signing secret (**change in production**) |
| `DATABASE_URL` | — | PostgreSQL async connection string |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | JWT expiry |
| `LLM_ENABLED` | `false` | Enable LLM threat summaries |
| `LLM_API_KEY` | — | OpenAI-compatible API key |
| `LLM_MODEL` | `gpt-4o-mini` | LLM model name |
| `DEBUG` | `false` | FastAPI debug mode |
| `LOG_LEVEL` | `INFO` | Logging verbosity |
| `CORS_ORIGINS` | `["http://localhost:3000"]` | Allowed CORS origins |

---

## 🐳 Production Deployment Notes

1. **Change `SECRET_KEY`** — generate with `openssl rand -hex 32`
2. **Set strong DB passwords** in environment — never commit `.env`
3. **Use HTTPS** — add Traefik/Nginx reverse proxy with TLS
4. **Run migrations** before starting: `alembic upgrade head`
5. **Train ML models** on real data for better classification accuracy
6. The backend container is **non-root** for security

---

## 🛠️ Tech Stack

- **Backend:** Python 3.12, FastAPI 0.115, SQLAlchemy 2.0 async, asyncpg, Alembic
- **Auth:** JWT (python-jose), bcrypt (passlib, 12 rounds)
- **ML:** scikit-learn (RandomForest, IsolationForest), numpy
- **LLM:** httpx + OpenAI-compatible REST API
- **Logging:** loguru
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS 3, Recharts, Axios
- **Database:** PostgreSQL 16
- **Cache:** Redis 7 (optional)
- **Deploy:** Docker + Docker Compose, Nginx (SPA)

---

## 📄 License

MIT — Built for portfolio/educational purposes. Not intended for production security infrastructure without thorough hardening.
