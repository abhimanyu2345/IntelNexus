# Meeting Intelligence Hub — Approach Document
*Cymonic.ai / Campus Recruitment 2026 Technical Challenge*

---

## Problem & Solution Design

Meeting transcripts are a gold mine of decisions and commitments that teams consistently fail to act on because the signal is buried in dialogue noise. The core design goal was to build a **structured intelligence layer** on top of raw text — not just a summarizer, but a system that surfaces *actionable* outputs (who, what, when) and makes the transcript *queryable*.

The architecture follows a clear separation: a **FastAPI backend** handles all AI processing asynchronously (so uploads never time out), while a **React/Vite frontend** polls for status and renders the results through a tabbed, component-driven UI.

---

## Key Technical Decisions

### 1. Hybrid AI Pipeline: Cloud LLM + Local Models
Rather than depending entirely on a cloud API, the system uses a **hybrid approach**:
- **Google Gemini 2.0 Flash** handles summarization, action item extraction, and decision extraction — tasks that require deep language understanding and structured JSON output.
- **Local HuggingFace Transformers** handle sentiment analysis (`DistilBERT`), emotion classification (`DistilRoBERTa`), and knowledge graph extraction (`REBEL`) — these run entirely offline with **no API cost or rate limit risk**.
- A **heuristic regex fallback** (`_heuristic_extract_action_items`, `_heuristic_extract_decisions`) ensures the system never returns empty results even if Gemini hits a 429 rate limit.

This three-tier defence (Gemini → Heuristics → Empty-safe fallback) makes the system robust in production.

### 2. RAG-Based Chatbot with ChromaDB
The contextual chatbot is implemented as a **Retrieval-Augmented Generation (RAG)** pipeline:
1. When a transcript is uploaded, it is chunked (1000 chars with 200-char overlap) and stored in **ChromaDB** with `all-MiniLM-L6-v2` embeddings.
2. When a user asks a question, the top-4 semantically similar chunks are retrieved and passed as context to Gemini, which generates a cited answer.
3. The response always includes source attribution (which meeting file the answer came from), directly satisfying the citation requirement.

### 3. Asynchronous Processing with Status Polling
Transcript analysis (especially the REBEL model) can take 30–60 seconds for large files. To prevent HTTP timeouts, the upload endpoint:
1. Creates the meeting record immediately and returns a `202`-style response with the meeting ID.
2. Runs the full AI pipeline as a **FastAPI `BackgroundTask`** with its own fresh database session.
3. The frontend polls `GET /meetings/{id}` every 2 seconds until `status === "completed"`, showing a live progress bar in the meantime.

### 4. Knowledge Graph with REBEL
The REBEL (Relation Extraction By End-to-end Language generation) model extracts `(subject, relation, object)` triplets from the transcript text entirely locally. These are enriched with extracted decisions and action items as typed graph nodes (Entity, Decision, Action) and visualized as an interactive force-directed graph using `react-force-graph-2d` with custom canvas rendering (glow effects, conditional labelling by zoom level).

---

## Tech Stack Summary

| Component | Choice | Rationale |
|---|---|---|
| Backend | FastAPI | Async-native, fast, auto-generates OpenAPI docs |
| Database | SQLite + SQLAlchemy | Zero-config, sufficient for a prototype/demo |
| Vector Store | ChromaDB | Local persistent store, no external infra needed |
| LLM | Gemini 2.0 Flash | Fast, large context window (1M tokens), cost-effective |
| Embeddings | all-MiniLM-L6-v2 | Excellent semantic similarity, runs locally |
| Sentiment | DistilBERT | Lightweight, fast, no API cost |
| Emotion | DistilRoBERTa | Excellent 7-class emotion model |
| KG Extraction | REBEL-large | End-to-end relation extraction, no external calls |
| Frontend | React + Vite + TypeScript | Fast DX, type-safe API client |
| Animations | Framer Motion | Polished micro-interactions with minimal code |
| Charts | Recharts | React-native, composable chart library |

---

## What I Would Improve With More Time

1. **Better Speaker Attribution** — Parse speaker labels from VTT files to link action items to actual participant names automatically.
2. **Cross-Meeting Analytics** — A dashboard that aggregates action items across sessions to identify overdue or repeated items.
3. **Deployment** — Containerize with Docker Compose (backend + frontend + ChromaDB volume) and deploy to Railway + Vercel.
4. **Fine-tuned Models** — Fine-tune REBEL specifically on meeting transcript data for higher-quality knowledge graphs.
5. **Action Item Lifecycle** — Allow users to mark tasks as complete, reassign them, and send digest emails to assignees.
