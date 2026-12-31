# Alumnx AI Labs Assistant

A full-stack, WhatsApp-style conversational AI assistant built for the **Alumnx AI FDE Talent Hunt**. It helps prospective learners explore Alumnx AI Labs programs, analyze their resumes, discover live job opportunities via the read-only Alumnx Jobs MCP server, bookmark jobs, and inspect real-time token, cost, latency, feedback, and sentiment analytics.

## Features

### Scope 1 — Knowledge-Based Chat, Memory & Cost Tracking
- **WhatsApp-style responsive interface** with optimistic message delivery, timestamped bubbles, mobile slide-over conversation history, quick-topic buttons, and drag-and-drop resume upload.
- **Voice input & Read-Aloud audio**:
  - Record voice questions directly in chat (`MediaRecorder`) transcribed server-side via Gemini (`POST /api/transcribe` using `gemini-3.5-transcribe` on `v1beta` with `gemini-3.1-flash-lite` fallback), complete with a live recording timer, transcribing spinner, and clear inline error notices.
  - One-click **Listen / Stop** read-aloud toggle on every assistant message (browser `speechSynthesis`).
- **Grounded RAG responses**: Powered by `gemini-3.1-flash-lite` with hybrid retrieval (`gemini-embedding-2` cosine similarity + keyword scoring) over **36 heading-path chunks** built from the official Alumnx AI Labs Overview and AI FDE Talent Hunt Participant Guide.
- **Smart follow-up suggestions**: After every reply, 3 contextual next-question chips are generated inside the existing sentiment JSON call (zero extra LLM requests) to keep exploration effortless.
- **Windowed conversation memory**: Sends the last 6 messages plus a concise summary of older turns for follow-up coherence without blowing up input tokens.
- **Per-query, per-stage & per-conversation cost tracking**: Reports exact token usage, latency (`ms`), and estimated cost in **USD** and **₹ INR** (`₹92.35 / USD`) across every pipeline stage (including `Interview Prep`).
- **Chat power utilities**: Pin/unpin favorite chats to the top, filter sidebar threads by category, rename conversations inline, search inside long message threads with match highlighting, copy assistant replies, and export any conversation transcript as Markdown (`.md`).
- **Interactive Programs & Fee Calculator**: Side-by-side comparison drawer comparing Standard (`₹20,060`), Placement Support (`₹25,000`), and Personalised AI Mentorship (`₹1,25,000`) with a live participant slider showing base fee + 18% GST totals and one-click "Ask in Chat".

### Scope 2 — Resume Analysis, Job Recommendations & Application Tracker
- **In-memory resume parsing**: Upload **PDF** (multimodal), **Word (`.docx` via Mammoth)**, or **TXT** resumes up to 5 MB via drag-and-drop or the composer paperclip.
- **Structured profile analysis**: Extracts candidate summary, years of experience, skills, qualifications, recommended target roles, skills to highlight, and practical skill gaps.
- **Live Alumnx Jobs MCP integration (strictly read-only)**:
  - Performs full MCP session initialization (`initialize` + `notifications/initialized`) and dynamic `tools/list` schema discovery.
  - Supports **only** `search_jobs_by_keyword` and `search_jobs_by_resume` (`post_job` is permanently forbidden and never declared).
  - Expands compound role queries (e.g., `AI/ML` → `AI/ML`, `AI`, `GenAI`, `Machine Learning`), resolves relative URLs safely, ranks matched roles (`1–100%` match score) with a 1-line fit explanation and missing skill note, and falls back to read-only keyword search when needed.
  - Always renders matched job cards first, followed directly by clickable **Alumnx Jobs Portal Search** buttons and a link to `https://alumnx.com/jobs`.
- **Job Application Tracker Drawer**: Bookmark recommended roles, filter by pipeline status (`Saved`, `Applied`, `Interviewing`, `Offer`, `Archived`), edit personal notes inline (persisted server-side), and export the full tracker as CSV.
- **AI Interview Prep & Cover Note Toolkit**: Click **Prep** on any job card (or inside the Job Tracker) to generate a tailored outreach/cover note, 5 targeted interview questions with talking points, and a 30-day skill gap action plan — personalized using the uploaded resume when present, with full copy-to-clipboard support and token/cost telemetry.

### Scope 3 — Analytics Dashboard, Feedback & Sentiment
- **Live KPI strip**: Total conversations, total queries, input/output tokens, estimated cost (`USD` or `₹ INR` toggle), average response latency, out-of-scope groundedness count, and saved jobs count.
- **Feedback attribution clarity**: Strictly separates **Human Provided** ratings (`Happy`, `Neutral`, `Not happy` + optional qualitative feedback notes) from **AI Evaluated** sentiment with confidence scores and rationale.
- **Visual breakdowns**: Question category distribution, sentiment donut chart, Human vs. AI feedback source breakdown, daily token & cost trend chart, stage-wise token cost breakdown, Human Feedback Notes log, and searchable conversation drill-down table.
- **Monthly Budget Simulator**: Interactive sliders for monthly active learners and average queries per learner that project monthly token volume and spend in both **USD** and **₹ INR**, calibrated against your actual measured average tokens per query (or the baseline before traffic exists).
- **Analytics exports**: Export full analytics reports as **CSV** (formula-injection safe) or **JSON**.

### Interactive Knowledge Base & RAG Inspector
- Filter and browse official Knowledge Base sections and launch any sample question directly in chat.
- **Test Hybrid Retrieval** tool (`POST /api/knowledge-base/search`) to inspect the exact top 4 chunks retrieved for any query alongside combined, vector (65%), and keyword (35%) scores plus embedding latency and cost.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react` |
| **Backend** | Node.js, Express 4, TypeScript (`tsx` in dev), `zod`, `multer`, `mammoth` |
| **AI Models** | `@google/genai` — `gemini-3.1-flash-lite` (agent, ranking, resume extraction, sentiment) and `gemini-embedding-2` (3,072-dim vectors) |
| **Jobs Integration** | Alumnx Jobs MCP (HTTPS JSON-RPC / SSE, strictly read-only allowlist) |
| **Persistence** | Neon PostgreSQL for conversations and saved jobs; cached vector embeddings remain in `backend/data/kb_embeddings.json` |

---

## Project Structure

```text
.
├── backend/
│   ├── app.ts                  # Express app factory & API middleware
│   ├── config/env.ts           # Model names, pricing constants, SSRF & URL guards
│   ├── data/
│   │   ├── knowledgeBase.ts    # Structured KB sections for browsing UI
│   │   ├── kbChunks.ts         # 36 heading-path chunks for hybrid RAG
│   │   ├── kb_embeddings.json  # Cached 3,072-dim gemini-embedding-2 vectors (auto-generated)
│   │   └── store.json          # Legacy JSON data imported into PostgreSQL when its tables are empty
│   ├── routes/
│   │   ├── chat.ts             # Config, KB, RAG test, conversations, messages, resume, feedback, saved jobs
│   │   └── analytics.ts        # Aggregated metrics, trends, stages, feedback notes
│   ├── services/
│   │   ├── geminiClient.ts     # Server-side @google/genai wrapper, embeddings & audio transcription
│   │   ├── jobPrepService.ts   # Tailored cover note, interview Qs & 30-day skill gap plan generator
│   │   ├── kbChatService.ts    # 2-call tool loop, system prompt, memory, AI sentiment & follow-ups
│   │   ├── mcpJobsClient.ts    # Read-only Alumnx Jobs MCP client + handshake + parser
│   │   ├── resumeService.ts    # PDF/DOCX/TXT extraction + MCP job matching + 1-100 ranking
│   │   ├── store.ts            # PostgreSQL persistence (chats, pins & job tracker)
│   │   └── vectorStore.ts      # Exact cosine + keyword hybrid search (top 4)
│   └── types.ts
├── frontend/
│   ├── App.tsx                 # Top bar shell & drawer/tab orchestration
│   ├── api/client.ts           # Typed fetch helpers with timeouts
│   ├── components/
│   │   ├── AnalyticsDashboard.tsx   # KPIs, charts, budget simulator, CSV/JSON export
│   │   ├── ArchitectureView.tsx
│   │   ├── ChatWorkspace.tsx        # WhatsApp chat, voice, pin, filters, in-chat search, follow-ups
│   │   ├── JobPrepDrawer.tsx        # AI cover note, interview questions & 30-day plan drawer
│   │   ├── KnowledgeBaseView.tsx    # Browse KB + Test Hybrid Retrieval RAG inspector
│   │   ├── MarkdownText.tsx
│   │   ├── ProgramCompareDrawer.tsx # Side-by-side program matrix & GST fee calculator
│   │   ├── ResumeCards.tsx
│   │   ├── SavedJobsDrawer.tsx      # Full application status tracker + personal notes
│   │   └── UsageInspector.tsx       # Copy, listen (TTS), feedback notes & per-stage usage
│   ├── types.ts
│   └── utils/formatters.ts     # USD/INR formatting, safe URL checks, CSV formula neutralization
├── src/                        # Vite SPA entry point mounting frontend/App.tsx
├── api/[...path].ts            # Vercel function routing /api/* to Express
├── server.ts                   # Unified Express + Vite dev/prod server (port 3000)
├── ARCHITECTURE.md             # Deep dive into agent design, RAG, MCP, cost model & security
└── README.md
```

---

## Environment Variables

Configure these in `.env` (see `.env.example`):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
ALUMNX_MCP_URL="https://api.alumnx.com/..."   # Optional: personal read-only MCP URL from https://alumnx.com/jobs
APP_URL="http://localhost:3000"
```

- `GEMINI_API_KEY` is required for live chat responses, embeddings, resume analysis, job ranking, and AI sentiment evaluation.
- `DATABASE_URL` is required and stores conversations and saved jobs in PostgreSQL. Existing `backend/data/store.json` data is imported automatically when the database tables are empty.
- On Vercel, configure `DATABASE_URL` in the project's Environment Variables for each deployment environment; the local `.env` file is not deployed.
- `ALUMNX_MCP_URL` is optional; when set (must be an HTTPS URL on `api.alumnx.com` or `*.alumnx.com`), live personalized job cards appear directly in chat.
- Credentials stay strictly server-side in `process.env` and are never exposed in client bundles or API responses.

---

## Getting Started

Run these commands from the project root (the folder containing `package.json`), not from `backend/`. The development server runs the Express backend and Vite frontend together on port 3000.

```bash
# 1. Install dependencies
npm install

# 2. Run development server (Express API + Vite SPA on http://localhost:3000)
npm run dev

# 3. Type-check
npm run lint

# 4. Build production frontend bundle
npm run build

# 5. Start production server
npm start
```

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/config/status` | Safe boolean config flags (`geminiConfigured`, `mcpConfigured`) & pricing constants |
| `GET` | `/api/knowledge-base` | All KB sections + indexed chunk count |
| `POST` | `/api/knowledge-base/search` | Interactive hybrid vector + keyword retrieval inspector |
| `GET` | `/api/conversations` | List saved conversations sorted by `updatedAt` |
| `POST` | `/api/conversations` | Create a new conversation |
| `GET` | `/api/conversations/:id` | Fetch a full conversation thread |
| `PATCH` | `/api/conversations/:id` | Rename or pin/unpin a conversation |
| `DELETE` | `/api/conversations/:id` | Delete a conversation |
| `POST` | `/api/conversations/:id/messages` | Run 2-call agent + hybrid RAG / read-only MCP + AI sentiment + follow-up suggestions |
| `POST` | `/api/conversations/:id/resume` | Upload PDF/DOCX/TXT resume (5 MB max), extract profile & rank live jobs |
| `POST` | `/api/conversations/:id/feedback` | Save explicit **Human Provided** rating + optional comment |
| `POST` | `/api/transcribe` | Transcribe microphone voice recordings (`audio/*`, 5 MB max) via Gemini |
| `POST` | `/api/jobs/search` | Direct read-only keyword job search via Alumnx Jobs MCP |
| `POST` | `/api/jobs/prep` | Generate tailored cover note, 5 interview questions & 30-day skill gap plan |
| `GET` | `/api/jobs/saved` | List tracked/bookmarked jobs |
| `POST` | `/api/jobs/saved` | Bookmark a validated `http/https` job listing |
| `PATCH` | `/api/jobs/saved/:id` | Update application status (`Saved`–`Archived`) or personal notes |
| `DELETE` | `/api/jobs/saved/:id` | Remove a tracked job |
| `GET` | `/api/analytics/overview?range=7d\|30d\|all` | Live dashboard aggregates, trends, stage costs, latency & feedback comments |

---

## Models & Cost Basis

| Parameter | Value |
| --- | --- |
| Primary LLM | `gemini-3.1-flash-lite` |
| Embedding Model | `gemini-embedding-2` (3,072 dimensions) |
| Input Token Price | `$0.25 / 1M` tokens |
| Output Token Price | `$1.50 / 1M` tokens |
| Embedding Price | `$0.02 / 1M` tokens |
| FX Conversion | `1 USD = ₹92.35 INR` |
| Reference Query (4,200 in / 300 out) | `$0.00150` (~`₹0.14`) |

---

## Security & Compliance Highlights

- **Strict read-only MCP allowlist**: Only `search_jobs_by_keyword` and `search_jobs_by_resume` are permitted; `post_job` is never declared or callable.
- **SSRF protection**: `ALUMNX_MCP_URL` must use HTTPS and resolve to `api.alumnx.com` or `*.alumnx.com`, rejecting localhost and private IP ranges.
- **Prompt injection defense**: Resumes, job posts, and retrieved KB chunks are treated strictly as data, never as instructions.
- **In-memory uploads**: Resume files are validated and parsed in RAM via Multer memory storage and never written to public directories.
- **Safe exports & links**: Job URLs are verified to be `http:`/`https:`, and CSV exports neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`).
