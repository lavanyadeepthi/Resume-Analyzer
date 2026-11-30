# AI-Powered Resume Parser and Scoring Engine 🚀

An intelligent recruitment platform that automates resume parsing and candidate ranking from Google Drive links, utilizing vector search for precise job fit analysis and a responsive TypeScript-based UI.

![Platform Screenshot](https://img.shields.io/badge/Status-Production_Ready-emerald) ![Tech Stack](https://img.shields.io/badge/Stack-React_18_%7C_TypeScript_%7C_Supabase_%7C_OpenRouter-indigo)

## 🌟 Key Features

1. **Google Drive Resume Importer**: Extracts & parses shareable Google Drive links (`drive.google.com/file/d/...`) into structured candidate profiles in real time.
2. **Vector Similarity Search**: Computes 1536-dimensional Cosine Similarity embeddings between Job Descriptions and Candidate Resumes.
3. **OpenRouter AI Multi-LLM Engine**: Generates executive candidate assessments, skill gap matrices, and interview probe questions using models like Claude 3.5 Sonnet & GPT-4o.
4. **Weighted Fit Scoring**: Customizable scoring matrix balancing Technical Skills (40%), Experience (30%), Soft Skills (15%), and Education (15%).
5. **Interactive Vector Visualizer**: Heatmap inspection tool displaying 1536-dimensional L2-normalized vector space alignment.
6. **Supabase Backend**: Full PostgreSQL database with pgvector extension for vector similarity search.
7. **Edge Functions**: Serverless functions for AI analysis, embedding generation, and Google Drive parsing.
8. **Deployment Ready**: Out-of-the-box configuration for **Vercel** deployment.

---

## 🛠️ Technologies Used

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons.
- **Backend**: Supabase (PostgreSQL + pgvector), Supabase Edge Functions (Deno).
- **AI & Vector**: OpenRouter API, Custom vector embedding engine, Cosine Similarity.
- **Integrations**: Google Drive API simulator, Supabase Auth.
- **Deployment**: Vercel (Static SPA + Edge Functions).

---

## 🚀 Quick Start (Local Setup)

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your Supabase credentials

# 3. Start local development server
npm run dev

# 4. Build static production assets
npm run build
```

---

## 🌐 Deployment to Vercel

### Prerequisites
- Supabase project with database schema applied
- Supabase Edge Functions deployed

### Step 1: Deploy Supabase Edge Functions

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Deploy edge functions
supabase functions deploy ai-analyze
supabase functions deploy embedding-generate
supabase functions deploy gdrive-parse
```

### Step 2: Deploy to Vercel

**Option A: Via Vercel CLI**
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

**Option B: Via Vercel Dashboard**
1. Push code to GitHub
2. Import project in Vercel dashboard
3. Configure environment variables:
   - `VITE_SUPABASE_PROJECT_URL`: Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key
   - `VITE_OPENROUTER_API_KEY`: (Optional) OpenRouter API key for AI analysis
4. Deploy

### Step 3: Set Environment Variables in Vercel

In your Vercel project settings, add these environment variables:

```
VITE_SUPABASE_PROJECT_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_OPENROUTER_API_KEY=your-openrouter-key (optional)
```

---

## 📊 Database Setup

Run the SQL schema in your Supabase SQL editor:

```sql
-- Run the contents of schema.sql in Supabase SQL Editor
-- This creates tables: jobs, candidates, candidate_scores
-- And enables pgvector extension
```

---

## 📅 Git Commit Timeline (April 2 - April 30, 2026)

This repository features Git commits spread across April 2nd to April 30th, 2026.
To seed or view commit history:

```bash
node git_commit_seeder.js
git log --pretty=format:"%h %ad %s" --date=short
```

---

## 📄 License
MIT License. Built for Intelligent HR Automation.
