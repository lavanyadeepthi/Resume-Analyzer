# TalentFit — AI Resume Screening & Candidate Intelligence

**TalentFit** is a full-stack resume parsing, semantic skill matching, and candidate scoring platform built with React, TypeScript, Vite, Tailwind CSS, OpenRouter, Pinecone, and Supabase (`pgvector`). It evaluates resumes by meaning—factoring in listed skills, **projects and project technologies**, work history, and 1536-dimensional cosine similarity—with transparent plain-English score breakdowns and privacy-protected peer benchmarking.

![Status](https://img.shields.io/badge/Status-Production_Ready-4BB58A) ![Stack](https://img.shields.io/badge/Stack-React_18_%7C_TypeScript_%7C_OpenRouter_%7C_Pinecone_%7C_Supabase-336CA3)

---

## Key Features

1. **Multi-Mode Resume Intake (`Upload PDF`, `Google Drive`, `Paste Text`)**
   - **Direct File Upload**: Parses real `.pdf`, `.txt`, and `.md` resumes client-side using `pdfjs-dist` with Unicode ligature/bullet normalization (`normalizeResumeText`).
   - **Google Drive & Google Docs Importer (`/api/gdrive-parse`)**: Downloads publicly shared Drive PDFs (`drive.google.com/file/d/...`), Google Docs (`docs.google.com/document/d/...`), and virus-scan interstitial links server-side on Vercel, with automatic client-side `pdfBase64` fallback.
   - **Direct Text Paste**: Instant parsing and scoring from pasted resume text.

2. **Project, Technology Stack & Fresher-Accurate Parsing**
   - Extracts contact details, listed skills, formal experience, education, and **personal/academic projects with technologies used** (`entryType: 'project'`, `technologies[]`).
   - Strictly isolates formal `WORK EXPERIENCE` / `INTERNSHIP` date ranges so Education dates (`2022–2026`) or summary phrasing never inflate years of experience for freshers (`0 years`).
   - Retroactively hydrates existing candidate records from `rawText` (`enrichCandidateFromRawText`).

3. **Semantic Skill Matching & 1536-Dim Vector Search**
   - **Directed Semantic Skill Ontology**: Evaluates required JD skills by meaning rather than blind keyword substrings (e.g., *TypeScript → JavaScript*, *Tailwind CSS → CSS3 & Responsive Design*, *Axios → REST API*, *GitHub → Git*), with whole-token boundaries so `Java` never falsely matches `JavaScript`.
   - **OpenRouter + Pinecone Vector Indexing (`/api/pinecone`)**: Generates L2-normalized 1536-dimensional embeddings (`openai/text-embedding-3-small`) or synchronized local semantic concept vectors (`detectEmbeddingKind` prevents legacy hash space mismatches), with Pinecone vector upsert/query (`topK = 100`) and Supabase `pgvector` support.

4. **Transparent Plain-English Scoring & Pipeline Guide**
   - **Why Your Fit Score Is X%**: Breaks down exact weighted contributions (**Technical Skills 40%**, **Experience & Projects 30%**, **Semantic & Collaboration 15%**, **Education 15%**) plus concrete strengths and improvement gaps.
   - **Visible 4-Step Pipeline Guide**: Explains extraction, 1536-dim embeddings, meaning-based project matching, and why individual candidate scores stay independent while **Pool Average Fit** reflects the active pool mean.
   - **Interactive Similarity Matrix Modal**: Visualizes the first 64 L2-normalized vector dimensions alongside plain-English cosine interpretation.

5. **Privacy-Protected Peer Benchmark View & Ownership Controls**
   - **Your Uploaded Resumes**: Full **Review** access (email, phone, Resume File link, JSON Export, OpenRouter AI deep assessment, interview questions, work/project bullets, education) plus one-click **Delete Resume** so users can remove their resume from the database after viewing their score.
   - **Peer Resumes**: Personal contact info (email, phone, LinkedIn, Drive links), company history, bullet details, and education are redacted—showing only name, fit scores, skills, and **project headings + technologies** for resume benchmarking.
   - **Verify Email to Claim**: Users who uploaded from another device can verify their email address inside **View Benchmark** to unlock full review and deletion.

6. **Responsive Airy Slate-Blue Enterprise UI**
   - Custom Midnight/Slate-Blue design system (`#1E293B` canvas, `#263449` cards, `#336CA3` accents, `#4BB58A` success states) with stacked mobile candidate cards, responsive navigation, and scrollable modals.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React
- **PDF & Parsing**: `pdfjs-dist` (client + Vercel Node serverless worker), custom structured project/skill parser
- **AI & Embeddings**: OpenRouter API (`openai/gpt-4o-mini`, `anthropic/claude-3.5-sonnet`, `google/gemini-2.5-flash`, `meta-llama/llama-3.3-70b-instruct`, `openai/text-embedding-3-small`)
- **Vector & Database**: Pinecone REST API (`/api/pinecone`), Supabase PostgreSQL + `pgvector` (`schema.sql`), automatic `localStorage` fallback
- **Hosting & Serverless**: Vercel (`api/gdrive-parse.ts`, `api/pinecone.ts`, `vercel.json`)

---

## Project Structure

```text
├── api/
│   ├── gdrive-parse.ts          # Vercel serverless Google Drive PDF & Docs fetcher/parser
│   └── pinecone.ts              # Vercel serverless Pinecone upsert, query & status proxy
├── src/
│   ├── components/
│   │   ├── ApiSettingsModal.tsx       # OpenRouter model/key & Pinecone configuration modal
│   │   ├── CandidateDetailModal.tsx   # Full review, "Why This Score", Peer privacy view & claim
│   │   ├── CandidateLeaderboard.tsx   # Desktop table + stacked mobile cards
│   │   ├── Header.tsx                 # Responsive top nav & mobile tab bar
│   │   ├── JobSelector.tsx            # Active JD switcher, new role creator & weight bar
│   │   ├── PipelineGuide.tsx          # 4-stage scoring pipeline explainer
│   │   ├── ResumeUploader.tsx         # Upload PDF, Google Drive & Paste Text intake
│   │   ├── StatsOverview.tsx          # Active Role, Candidates, Strong Matches & Pool Average
│   │   └── VectorVisualizerModal.tsx  # 1536-dim cosine similarity matrix & guide
│   ├── data/
│   │   ├── mockCandidates.ts          # Seeded demo benchmark peer profiles
│   │   └── mockJobs.ts                # Default target job descriptions
│   ├── services/
│   │   ├── gdriveParser.ts            # Google Drive import + client pdfBase64 fallback
│   │   ├── openRouterService.ts       # LLM parsing, semantic review & embeddings
│   │   ├── pdfParser.ts               # pdfjs-dist extraction with text normalization
│   │   ├── pineconeService.ts         # Pinecone client wrapper
│   │   ├── supabaseApi.ts             # Supabase CRUD, ownership tracking & local fallback
│   │   ├── supabaseClient.ts          # Supabase JS client initialization
│   │   └── vectorEngine.ts            # Directed semantic ontology, project scoring & cosine
│   └── App.tsx                        # Main workspace state & orchestration
├── schema.sql                         # Supabase PostgreSQL + pgvector schema & match_candidates RPC
└── vercel.json                        # Vercel SPA & API rewrite configuration
```

---

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add VITE_SUPABASE_PROJECT_URL, VITE_SUPABASE_ANON_KEY, and optionally VITE_OPENROUTER_API_KEY

# 3. Start local Vite dev server
npm run dev

# 4. Type-check and build for production
npm run build
```

---

## Database & Deployment Setup

### 1. Supabase (`pgvector`)
Run [schema.sql](./schema.sql) in the **Supabase SQL Editor** to create:
- Tables: `jobs`, `candidates`, `candidate_scores`
- `vector(1536)` HNSW indexes and the `match_candidates` cosine similarity RPC
- Row Level Security policies

*(When `schema.sql` has not been applied yet, the app automatically falls back to browser `localStorage` persistence with 2 seeded demo peer profiles.)*

### 2. Vercel Environment Variables
Add in **Vercel Project Settings -> Environment Variables**:
- `VITE_SUPABASE_PROJECT_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anon/publishable key
- `VITE_OPENROUTER_API_KEY`: *(Optional)* OpenRouter API key for live AI evaluation & embeddings
- `PINECONE_API_KEY`: *(Optional)* Pinecone API key for serverless `/api/pinecone`
- `PINECONE_INDEX_NAME`: *(Optional)* Defaults to `resume-embeddings-1536`

---

## License
MIT License. Built for Intelligent Recruitment & Semantic Candidate Screening.
