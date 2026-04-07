# 🧠 Meeting Intelligence Hub

> Transform raw meeting transcripts into structured, actionable intelligence — automatically.

---

## 📌 Project Title

**Meeting Intelligence Hub** — An AI-powered platform that turns meeting transcripts into structured insights.

---

## ❗ The Problem

Organizations hold dozens of meetings every week, each producing transcripts that can run 20+ pages long. Critical information — decisions made, tasks assigned, reasoning behind strategies — gets buried in pages of dialogue and effectively gets lost. This forces teams into a painful "Double Work" cycle of re-discussing things that were already decided, instead of executing on them.

---

## ✅ The Solution

Meeting Intelligence Hub ingests raw `.txt` and `.vtt` transcript files and runs them through a multi-stage AI pipeline to:

1. **Extract Decisions & Action Items** — automatically surface who needs to do what and by when, presented in a clean exportable table.
2. **Contextual Query Chatbot** — let users ask natural language questions across all uploaded transcripts and receive cited, accurate answers grounded in the actual meeting content.
3. **Sentiment Analysis** — visualize the emotional arc of each meeting through a segment-by-segment vibe score chart and sentiment breakdown.
4. **Knowledge Graph** — an interactive force-directed graph mapping entities, decisions, and actions extracted from the transcript using a local REBEL transformer model.
5. **Emotion Detection** — per-segment emotion classification (joy, anger, sadness, fear, surprise, neutral) using a local DistilRoBERTa model.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend Language** | TypeScript (React 19 + Vite) |
| **Frontend Framework** | React Router v7, Framer Motion, Recharts, react-force-graph-2d |
| **Styling** | Vanilla CSS (CSS Modules + CSS Variables) |
| **PDF/CSV Export** | jsPDF + jsPDF-AutoTable |
| **Backend Language** | Python 3.11+ |
| **Backend Framework** | FastAPI + Uvicorn |
| **Database** | SQLite (via SQLAlchemy ORM) |
| **Vector Store** | ChromaDB (persistent, local) |
| **Embeddings** | `all-MiniLM-L6-v2` via `sentence-transformers` |
| **LLM (Summarization & Chat)** | Google Gemini 2.0 Flash API (with heuristic fallback) |
| **Sentiment Analysis** | `distilbert-base-uncased-finetuned-sst-2-english` (HuggingFace Transformers) |
| **Emotion Classification** | `j-hartmann/emotion-english-distilroberta-base` (HuggingFace Transformers) |
| **Knowledge Graph Extraction** | `Babelscape/rebel-large` (local REBEL transformer) |

---

## ⚙️ Setup Instructions

### Prerequisites

- Python 3.11+
- Node.js 18+
- A Google Gemini API Key ([get one here](https://aistudio.google.com/app/apikey))

---

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd ceyntic_Project
```

---

### 2. Backend Setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv

# On Windows:
.venv\Scripts\activate

# On macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install fastapi uvicorn sqlalchemy python-dotenv chromadb \
    sentence-transformers transformers torch \
    google-genai pydantic

# Configure environment variables
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY
```

**`.env` file contents:**
```
GEMINI_API_KEY="your_gemini_api_key_here"
```

```bash
# Start the backend server
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

> ⚠️ **Note:** On first run, the backend will download several AI models (~2-3 GB total): REBEL, DistilBERT, DistilRoBERTa, and MiniLM. This is a one-time download. Please allow 5–10 minutes.

The API will be available at: `http://127.0.0.1:8000`  
Interactive API docs: `http://127.0.0.1:8000/docs`

---

### 3. Frontend Setup

Open a **new terminal** (keep the backend running):

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at: `http://localhost:5173`

---

## 🚀 How to Use

1. **Upload a Transcript** — Go to "Upload Transcripts" and drag-and-drop a `.txt` or `.vtt` file. The AI pipeline runs automatically in the background.
2. **View Insights** — Navigate to a meeting to see:
   - **Summary & Sentiment** — AI-generated summary + emotional arc chart
   - **Decisions & Tasks** — Structured table of all action items with assignee and deadline; export to **CSV** or **PDF**
   - **Knowledge Map** — Interactive force-directed graph of entities and relationships
   - **Raw Transcript** — Full text view
3. **Ask Questions** — Click "Ask AI Copilot" on any meeting detail page to query across all uploaded transcripts with cited answers.

---

## 📁 Project Structure

```
ceyntic_Project/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── database.py          # SQLite + SQLAlchemy setup
│   ├── models.py            # ORM models (Meeting, ActionItem, Decision)
│   ├── schemas.py           # Pydantic schemas
│   ├── routers/
│   │   ├── upload.py        # File upload + background AI processing
│   │   ├── meetings.py      # Meeting CRUD + dashboard summary
│   │   ├── chat.py          # RAG-based contextual chatbot
│   │   └── emotions.py      # Per-segment emotion detection
│   └── services/
│       ├── llm_service.py   # Gemini API + transformer pipelines
│       ├── processing.py    # Orchestrates full analysis pipeline
│       └── vector_db.py     # ChromaDB store + semantic search
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── ActionItemTable.tsx   # Decisions & tasks table + CSV/PDF export
    │   │   ├── ChatbotPanel.tsx      # Slide-in AI chatbot with citations
    │   │   ├── MeetingGraph.tsx      # Force-directed knowledge graph
    │   │   ├── SentimentDashboard.tsx # Vibe score + sentiment charts
    │   │   ├── Sidebar.tsx           # Navigation sidebar
    │   │   └── TopBar.tsx            # Search bar + actions
    │   ├── pages/
    │   │   ├── Dashboard.tsx         # Overview + recent meetings
    │   │   ├── MeetingDetail.tsx     # Tabbed per-meeting analysis view
    │   │   └── UploadPortal.tsx      # Drag-and-drop upload with status polling
    │   └── services/
    │       └── api.ts                # Type-safe backend API client
    └── index.html
```

---

## 🔮 What I Would Improve With More Time

- **Authentication** — Add user accounts so teams can share and organize meeting archives privately.
- **Multi-file Cross-Meeting Search** — Improve the chatbot to reason across multiple specific meetings simultaneously with better context selection.
- **Hosted Deployment** — Deploy backend to Railway/Render and frontend to Vercel for a live shareable URL.
- **Speaker Diarization** — Automatically identify and label speakers from raw audio files (not just pre-transcribed text).
- **Action Item Tracking** — Allow users to mark action items as "Done" and get weekly digest emails.
- **Better KG Extraction** — Fine-tune the REBEL model specifically on meeting transcripts for higher-quality knowledge graphs.

---

## 📄 License

This project was built as a submission for **Cymonic.ai / Campus Recruitment 2026 Technical Challenge**.

---

*Built with ❤️ using FastAPI, React, ChromaDB, and Google Gemini.*
