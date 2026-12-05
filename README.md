# Orvexa

**Tagline:** *Detect. Understand. Protect.*

Orvexa is a mobile-first multilingual fraud intelligence and interactive voice-based safety assistant built to help ordinary smartphone users, elders, students, and small business owners detect suspicious communication, decode psychological manipulation tactics, and take safe action in **English**, **Kannada (ಕನ್ನಡ)**, and **Hindi (हिन्दी)**.

> **"Don't just detect the scam. Decode the manipulation."**

---

## Key Features

- **Multi-Modal Fraud Analysis**:
  - **Text Messages**: Paste SMS, WhatsApp, email, or call transcripts (English, Kannada, Hindi, or mixed Hinglish/Kanglish).
  - **Screenshot OCR**: Drag-and-drop JPG, JPEG, PNG, or WEBP screenshots; extract text locally in-browser via **Tesseract.js**, edit before analysis, and inspect securely.
  - **Voice Recording Inspection**: Upload WAV, MP3, OGG, WEBM, or M4A recordings with header validation, browser `SpeechRecognition` dictation (where supported), and honest manual transcript fallback.
- **12 Fraud Categories**: Banking fraud, UPI/payment fraud, OTP theft, Digital Arrest scams, phishing, fake job/task scams, investment/crypto scams, lottery & reward scams, delivery/customs scams, impersonation scams, romance/gift scams, and other suspicious communication.
- **10 Psychological Manipulation Tactics**: Fear induction, artificial urgency, authority impersonation, reward baiting, trust exploitation, secrecy enforcement, financial pressure, emotional manipulation, threat-based coercion, and credential extraction — each backed by verbatim evidence from the message.
- **Explainable Risk Assessment**: Transparent risk score (`0–100`), documented point factors, `LOW` / `SUSPICIOUS` / `HIGH RISK` / `CRITICAL` classifications, and explicit verification limitations.
- **Voice-First Safety Guidance**: "Listen to Safety Advice" button with Play/Pause/Stop controls using browser `SpeechSynthesis` (`en-IN`, `kn-IN`, `hi-IN`) and graceful fallback to readable text.
- **Talk to Orvexa Assistant**: Context-aware safety assistant with 8 grounded workflows (including emergency `1930` / `cybercrime.gov.in` guidance when OTPs are shared, malicious APKs installed, or money transferred).
- **Real Dashboard & Privacy-First Persistence**: SQLite-backed history and Recharts analytics computed strictly from saved records (attractive empty state for new users, automatic OTP/account masking, no raw image/audio file retention).
- **PDF Export**: Export full analysis reports locally via `jsPDF`.

---

## Project Structure

```text
Orvexa/
├── backend/
│   ├── app/
│   │   ├── ai/                  # Language, Manipulation, Classifier, Risk, Localization, LLM, Voice
│   │   ├── api/                 # FastAPI REST routers
│   │   ├── core/                # Config & security/redaction/validation
│   │   ├── database/            # SQLite SQLAlchemy engine & sessions
│   │   ├── knowledge_base/      # Versioned fraud_kb.json + loader
│   │   ├── models/              # ORM models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/            # Analysis, Assistant, Dashboard services
│   │   └── main.py              # FastAPI entrypoint
│   ├── tests/                   # Pytest unit, API, and evaluation metric suites
│   ├── requirements.txt
│   └── requirements-optional.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # Logo, VoiceControls, AnalysisReport
│   │   ├── contexts/            # AppContext (language, theme, preferences)
│   │   ├── layouts/             # MainLayout (navbar, mobile drawer, footer)
│   │   ├── pages/               # LandingPage, AnalyzePage, AssistantPage, DashboardPage
│   │   ├── services/            # apiClient, voiceService, pdfExport
│   │   ├── styles/              # Tailwind v4 & theme variables
│   │   └── types/               # TypeScript API types
│   └── package.json
├── docs/ARCHITECTURE.md
├── .env.example
├── start-scamsense.bat
├── start-scamsense.ps1
└── README.md
```

---

## Windows Setup & Running Instructions

### Prerequisites
- **Python 3.11+** (tested on Python 3.14.3)
- **Node.js 18+** and **npm** (tested on Node v22.20.0, npm 10.9.3)

### 1. Install Dependencies

Open PowerShell in the project root (`Orvexa`):

**Backend:**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

**Frontend:**
```powershell
cd ..\frontend
npm install
```

*(Optional)* Copy `.env.example` to `.env` if you want to customize ports or enable a local Ollama instance (`ENABLE_OLLAMA=true`). No paid API keys are required.

### 2. Launch the Application

#### Option A: Combined Startup Script (Windows)
From the project root:
- Double-click `start-scamsense.bat`, **or**
- In PowerShell: `.\start-scamsense.ps1`

#### Option B: Two Terminals (Manual)

**Terminal 1 — Backend (FastAPI):**
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 — Frontend (Vite + React):**
```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.
FastAPI interactive Swagger API documentation is available at **http://127.0.0.1:8000/docs**.

---

## Running Tests

**Backend Tests (Pytest + Precision/Recall Evaluation):**
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v -s
```

**Frontend Tests & Production Build (Vitest + TypeScript + Vite):**
```powershell
cd frontend
npm test
npm run build
```

---

## Deploying to Vercel

Orvexa is pre-configured for full-stack Vercel deployment (React/Vite static frontend + Python FastAPI serverless backend via [vercel.json](vercel.json) and [api/index.py](api/index.py)):

1. Install Vercel CLI (`npm i -g vercel`) or connect this Git repository in the [Vercel Dashboard](https://vercel.com/new).
2. Run `vercel` (or `vercel --prod`) from the project root `Orvexa/`.
3. Vercel automatically:
   - Installs root Python dependencies (`requirements.txt`) for `/api/*`
   - Builds the Vite frontend (`frontend/dist`)
   - Routes `/api/*` and `/docs` to the FastAPI serverless handler over HTTPS
   - Uses `/tmp/orvexa.db` automatically when `VERCEL=1` is detected.

---

## Known Limitations

1. **Browser Voice Support**: Text-to-Speech (`SpeechSynthesis`) and Voice Input (`SpeechRecognition`) depend on the user's browser and OS voice packs (e.g., Chromium/Edge provide broader `en-IN`, `kn-IN`, and `hi-IN` voices than headless or privacy-hardened browsers). When unsupported, ScamSense AI disables speech input honestly and falls back to readable/editable text.
2. **Server-Side Audio STT**: No heavy Whisper/Vosk model is bundled by default so installation stays fast on standard Windows laptops. Uploaded audio files are validated and inspected for duration/metadata, and analyzed via browser speech dictation or manual transcript input.
3. **Screenshot OCR**: Tesseract.js executes locally in the browser (`eng` language model fetched by Tesseract.js on first OCR use unless cached); users can always edit or type extracted text before running analysis.
4. **Verification Scope**: Automated linguistic analysis cannot independently verify caller phone numbers, domain ownership, or bank sender IDs—users should always confirm directly through official bank apps or call **1930** in India for financial fraud emergencies.
