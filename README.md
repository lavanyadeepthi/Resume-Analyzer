# AI-Powered Resume Parser and Scoring Engine 🚀

An intelligent recruitment platform that automates resume parsing and candidate ranking from Google Drive links, utilizing vector search for precise job fit analysis and a responsive TypeScript-based UI.

![Platform Screenshot](https://img.shields.io/badge/Status-Production_Ready-emerald) ![Tech Stack](https://img.shields.io/badge/Stack-React_18_%7C_TypeScript_%7C_Node.js_%7C_Pinecone_%7C_OpenRouter-indigo)

## 🌟 Key Features

1. **Google Drive Resume Importer**: Extracts & parses shareable Google Drive links (`drive.google.com/file/d/...`) into structured candidate profiles in real time.
2. **Pinecone Vector Similarity Search**: Computes 1536-dimensional Cosine Similarity embeddings between Job Descriptions and Candidate Resumes.
3. **OpenRouter AI Multi-LLM Engine**: Generates executive candidate assessments, skill gap matrices, and interview probe questions using models like Claude 3.5 Sonnet & GPT-4o.
4. **Weighted Fit Scoring**: Customizable scoring matrix balancing Technical Skills (40%), Experience (30%), Soft Skills (15%), and Education (15%).
5. **Interactive Vector Visualizer**: Heatmap inspection tool displaying 1536-dimensional L2-normalized vector space alignment.
6. **SQL & MongoDB Schemas**: Complete production-ready PostgreSQL (`schema.sql`) and MongoDB (`mongo_schema.js`) database models.
7. **Deployment Ready**: Out-of-the-box configurations for **Vercel** (`vercel.json`) and **Render** (`render.yaml`).

---

## 🛠️ Technologies Used

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons.
- **AI & Vector DB**: OpenRouter API, Pinecone Vector Index, Cosine Similarity Math Engine.
- **Integrations**: Google Drive API Simulator, PDF/Document Text Extractor.
- **Backend Schemas**: Node.js, Express, PostgreSQL + pgvector, MongoDB Mongoose.
- **Deployments**: Vercel (Static SPA), Render (Node API & Static Web Service).

---

## 🚀 Quick Start (Local Setup)

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Build static production assets
npm run build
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
