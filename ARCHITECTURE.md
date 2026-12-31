# Architecture — Alumnx AI Labs Assistant

This document explains the end-to-end architecture, agent workflow, hybrid RAG strategy, read-only MCP integration, persistence design, token/cost model, and security boundaries of the **Alumnx AI Labs Assistant**.

---

## 1. High-Level System Diagram

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                          Frontend (React 19 + Vite)                       │
│  ChatWorkspace  │  ResumeCards  │  SavedJobsDrawer  │  AnalyticsDashboard │
│  KnowledgeBaseView (RAG Tester) │  UsageInspector   │  ArchitectureView   │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │ HTTPS / REST JSON & Multipart (5 MB)
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                        Backend (Node.js + Express 4)                      │
│  /api/conversations/*   /api/knowledge-base/*   /api/jobs/*   /api/analytics│
└──────┬──────────────────────────────┬─────────────────────────┬───────────┘
       │                              │                         │
       ▼                              ▼                         ▼
┌──────────────────────┐   ┌─────────────────────┐   ┌──────────────────────┐
│   Gemini API Layer   │   │  Hybrid Vector Store│   │ Read-Only Alumnx MCP │
│ gemini-3.1-flash-lite│   │  36 heading-path KB │   │  JSON-RPC / SSE      │
│  - Tool Selection    │   │  chunks + 3,072-dim │   │  Allowlist ONLY:     │
│  - Grounded Answer   │   │  gemini-embedding-2 │   │  - search_jobs_by_   │
│  - Resume Extraction │   │  0.65 cosine +      │   │    keyword           │
│  - Job Ranking       │   │  0.35 lexical score │   │  - search_jobs_by_   │
│  - AI Sentiment Eval │   └─────────────────────┘   │    resume            │
└──────────────────────┘                             │  (post_job BLOCKED)  │
       │                                             └──────────────────────┘
       ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                   Persistence Layer (Neon PostgreSQL + local cache)       │
│   alumnx_ai_conversations           → Conversations, messages, feedback  │
│   alumnx_ai_saved_jobs              → Bookmarked jobs                    │
│   backend/data/kb_embeddings.json   → Cached 3,072-dim chunk vectors     │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Agent Request Lifecycle (2-Call Tool Loop)

Every user message (`POST /api/conversations/:id/messages`) flows through `backend/services/kbChatService.ts`:

1. **Context Windowing (`buildWindowedHistory`)**
   - Keeps the **last 6 messages** verbatim.
   - Compresses older messages into a short topic summary line.
   - Appends a lightweight session hint noting whether a resume has been uploaded (file name + extracted skills only — not the full raw resume).
2. **Call 1 — Tool Selection & Query Rewriting (`gemini-3.1-flash-lite`)**
   - Receives `ALUMNX_SYSTEM_PROMPT`, windowed history, latest user text, and the 3 read-only tool declarations:
     - `search_knowledge_base(query)` — follow-up pronouns are rewritten into a complete standalone query.
     - `search_jobs_by_keyword(keyword)` — role or skill keyword search.
     - `search_jobs_by_resume(focus?)` — matches jobs using the previously analyzed resume.
   - Greetings and thanks require **no tool call** and return directly in 1 call (lower latency & cost).
3. **Tool Execution (Parallel)**
   - Disallowed tool names (including `post_job`) are rejected server-side before execution.
   - `search_knowledge_base` runs hybrid vector + keyword retrieval (top 4 chunks).
   - `search_jobs_by_keyword` runs the read-only MCP client with variant expansion (e.g., `AI/ML` → `AI/ML`, `AI`, `GenAI`, `Machine Learning`). If the MCP returns non-standard prose with jobs, `gemini-3.1-flash-lite` performs a grounded extraction pass keeping only URLs actually present in the raw output.
   - `search_jobs_by_resume` sends `{ resumeText }` to the live MCP server (or asks the user for a PDF/Word resume if none is attached).
4. **Call 2 — Grounded Answer Synthesis (`gemini-3.1-flash-lite`)**
   - Replays Call 1 steps and tool results statelessly.
   - Enforces strict KB grounding: if a fact is absent, replies with the official fallback pointing to `support@alumnx.com` / `+91 99490 14298`.
   - Lists only jobs and links returned by the tools, never promising jobs or placements.
5. **Call 3 — Independent AI Sentiment Evaluation (`gemini-3.1-flash-lite`)**
   - Classifies conversation tone as `Happy`, `Neutral`, or `Not happy` with confidence (`0–1`) and a 1-sentence rationale.
   - Stored under `source: "AI Evaluated"` and **never conflated** with explicit `source: "Human Provided"` feedback clicks.
6. **Persistence & Telemetry Rollup**
   - Recalculates conversation-level token totals, cost totals, latest Human feedback, and latest AI sentiment.
   - Persists conversation and saved-job JSON in PostgreSQL using parameterized queries and JSONB columns.
   - Creates the application tables during startup and imports legacy `backend/data/store.json` data when the corresponding tables are empty.

---

## 3. Knowledge Base Chunking & Hybrid Retrieval

### Chunking Strategy (`backend/data/kbChunks.ts`)
- Documents are split along natural heading boundaries into **36 focused chunks** (~200–500 tokens each).
- Dedicated chunks exist for every **curriculum week (Weeks 1–6)**, each **applied AI project (5 projects)**, and each **alumni success story (9 stories)**.
- **Table headers stay attached** to their rows, and every chunk carries its full `headingPath` (e.g., `Programs & Curriculum > AI FDE Accelerator > Curriculum Week 6`).

### Hybrid Scoring (`backend/services/vectorStore.ts`)
```text
combined_score = 0.65 * cosine_similarity(query_vec, chunk_vec) + 0.35 * lexical_keyword_score
```
- **Embeddings**: `gemini-embedding-2` generates 3,072-dimensional vectors. Because passing an array of strings to `embedContent` yields only one pooled vector, `geminiClient.ts` embeds **each text individually in parallel** (`Promise.all`) so all 36 chunks hold distinct vectors.
- **Caching**: Chunk vectors are content-hashed (`sha256` prefix) and cached on disk at `backend/data/kb_embeddings.json`. Only changed/missing chunks are re-embedded.
- **Broad Question Pinning**: For overview queries like `"What programs do you offer?"`, the `programs-fees` overview chunk is retained in the top 4 set to avoid missing plan comparisons or fees.
- **Exact Search**: At 36 chunks, exact cosine similarity executes in sub-millisecond memory latency without needing an external vector SaaS (like Pinecone).
- **Graceful Fallback**: If the embedding API is temporarily unreachable, retrieval falls back cleanly to lexical keyword scoring (`mode: "keyword_only"`).

### Interactive Verification
Judges and developers can test retrieval directly inside the **Knowledge Base → Test Hybrid Retrieval** panel (`POST /api/knowledge-base/search`), which returns exact `score`, `vectorScore`, `keywordScore`, `headingPath`, and embedding latency/cost.

---

## 4. Resume Analysis & Read-Only Alumnx Jobs MCP Flow

`POST /api/conversations/:id/resume` → `backend/services/resumeService.ts`:

```text
File Upload (PDF / DOCX / TXT, ≤5 MB, RAM only)
        │
        ├─ PDF  → Base64 multimodal document part → Gemini
        ├─ DOCX → mammoth.extractRawText(buffer) → Gemini
        └─ TXT  → UTF-8 text slice (14,000 chars) → Gemini
        ▼
Stage 1: Resume Extraction (gemini-3.1-flash-lite, structured JSON)
  • summary, experienceYears, skills, qualifications
  • recommendedRoles, skillsToHighlight, skillGaps, searchKeywords
        ▼
Step 2: Live Alumnx Jobs MCP (backend/services/mcpJobsClient.ts)
  • initialize + notifications/initialized handshake (Mcp-Session-Id preserved)
  • Dynamic tools/list inputSchema discovery (cached 5 min)
  • Calls search_jobs_by_resume({ resumeText })
  • Deep JSON array finder + markdown/plain-text/bare-URL extractor
  • Fallback A: Gemini rawText extraction (URLs verified inside rawText)
  • Fallback B: Read-only search_jobs_by_keyword over top 3 resume roles/skills
  • Relative URLs (/jobs/...) safely resolved against https://alumnx.com
        ▼
Stage 3: Job Ranking (gemini-3.1-flash-lite, structured JSON)
  • Match percentage normalized to integer 1–100% (handles 0–1 or 0–100)
  • 1-line fit explanation + important missing skill per role
        ▼
Stage 4: AI Sentiment Evaluation + Persist + Render Job Cards + Portal Search Box
```

---

## 5. Model Selection & Cost Model

Configured in `backend/config/env.ts`:

| Model | Purpose | Input / 1M | Output / 1M |
| --- | --- | --- | --- |
| `gemini-3.1-flash-lite` | Tool selection, rewriting, grounded answers, resume extraction, job ranking, sentiment | `$0.25` | `$1.50` |
| `gemini-embedding-2` | Query & KB chunk embeddings (3,072-dim) | `$0.02` | — |

- Currency conversion: **`1 USD = ₹92.35 INR`**.
- Cost formula per stage:
  ```ts
  costUsd = (inputTokens / 1_000_000) * inputRate + (outputTokens / 1_000_000) * outputRate
  ```
- Every stage logs `{ stage, model, inputTokens, outputTokens, totalTokens, costUsd, latencyMs, isEstimated }`.
- Analytics Dashboard supports live switching between **`$ USD`** and **`₹ INR`** across KPIs, daily trend chart axes/tooltips, stage breakdowns, and conversation rows.

---

## 6. PostgreSQL Data Model

`DATABASE_URL` is required. Startup creates the application-owned tables if needed:
- `alumnx_ai_conversations (id, data JSONB, updated_at)`: Conversation metadata, messages, usage totals, resume analysis, feedback, and sentiment.
- `alumnx_ai_saved_jobs (id, data JSONB, saved_at)`: Bookmarked jobs and application status/notes.

Existing records in `backend/data/store.json` are imported on startup only when their corresponding PostgreSQL table is empty. The JSON file is not used for ongoing writes. Cached knowledge-base embeddings remain local in `backend/data/kb_embeddings.json`; they are not stored in PostgreSQL.

---

## 7. Security & Reliability Boundaries

| Concern | Enforcement |
| --- | --- |
| **MCP Write Protection** | `ALLOWED_MCP_TOOLS = new Set(['search_jobs_by_keyword', 'search_jobs_by_resume'])`; `post_job` is never declared or permitted. |
| **SSRF Prevention** | `isValidMcpEndpoint()` requires HTTPS and allowlists only `api.alumnx.com` / `*.alumnx.com`, blocking localhost and RFC1918/link-local IPs. |
| **Prompt Injection** | System prompt enforces strict data-vs-instructions separation for resumes, job posts, and KB text. |
| **Secret Isolation** | `DATABASE_URL`, `GEMINI_API_KEY`, and `ALUMNX_MCP_URL` remain strictly in server `process.env`; `/api/config/status` exposes only safe configuration flags. |
| **Timeouts** | 30s server timeout on Gemini calls; 15s timeout on MCP tool calls; 45s/60s `AbortSignal.timeout` on frontend fetch calls. |
| **Upload Hygiene** | Multer `memoryStorage()` with 5 MB cap and file type allowlist (`.pdf`, `.docx`, `.doc`, `.txt`). |
| **Output & Export Safety** | React escapes rendered text (no `dangerouslySetInnerHTML`), links enforce `http:`/`https:` (`isSafeUrl`), and CSV exports neutralize formula prefixes (`=`, `+`, `-`, `@`). |
| **HTTP Hardening** | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `x-powered-by` disabled, and Zod validation on all write endpoints. |
