# FinPulse — AI-Powered Employee Financial Health Advisor

FinPulse is a full-stack fintech web application that evaluates employee financial health using a trained **XGBoost** classification pipeline and delivers plain-language personalized reports and conversational guidance via **LangChain + Google Gemini**.

---

## Architecture

```text
Koshpal_final/
├── backend/
│   ├── app/
│   │   ├── api/routes.py           # FastAPI endpoints (/api/health, validate, predict, report, chat)
│   │   ├── core/config.py          # Pydantic settings & CORS
│   │   ├── schemas/assessment.py   # Request/response schemas & business-rule validation
│   │   ├── services/financial_service.py # Calculations, ML bridge, AI report & chat
│   │   └── main.py                 # FastAPI app factory
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/ui/          # Reusable UI primitives
│   │   ├── contexts/               # Assessment & Toast state
│   │   ├── layouts/                # Responsive collapsible sidebar + mobile drawer
│   │   ├── pages/                  # Overview, Assessment, Analytics, Report, Assistant, History, Settings
│   │   ├── services/api.ts         # Typed API client
│   │   ├── types/financial.ts
│   │   └── utils/formatters.ts     # INR formatting & live calculations
│   └── package.json
├── financial_ai/
│   ├── predictor.py                # Existing XGBoost inference pipeline (source of truth)
│   └── langchain.py                # Existing 6-section Gemini report chain
├── models/
│   ├── final_xgboost_pipeline.pkl
│   ├── final_features.pkl
│   └── target_encoder.pkl
├── tests/
│   └── test_api.py
├── app.py                          # Original Streamlit reference application
└── .env.example
```

---

## Local Development Setup

### 1. Environment Variables
Copy `.env.example` to `.env` in the project root and set your Gemini API key:
```bash
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=...
```
> **Security:** Never commit `.env` or `financial_ai/.env` to version control. The `GEMINI_API_KEY` stays exclusively on the FastAPI backend.

### 2. Backend (FastAPI + XGBoost + LangChain)
```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt

cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Health check: `http://127.0.0.1:8000/api/health`

### 3. Frontend (React + TypeScript + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://127.0.0.1:8000` automatically during local development.

---

## Running Backend Tests

From the project root:
```bash
pytest tests/test_api.py -v
```

---

## Production Deployment Checklist

1. **Backend**:
   - Ensure `models/final_xgboost_pipeline.pkl`, `models/final_features.pkl`, and `models/target_encoder.pkl` are present on the backend host.
   - Set `GEMINI_API_KEY` and `CORS_ORIGINS` (exact deployed frontend origin(s)) as environment variables.
   - Start with `uvicorn app.main:app --host 0.0.0.0 --port 8000 --app-dir backend`.
2. **Frontend**:
   - Set `VITE_API_URL` to your deployed backend URL (e.g., `https://api.yourdomain.com`).
   - Build static assets with `npm run build` inside `frontend/` and serve `frontend/dist/`.
