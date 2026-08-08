-- PostgreSQL Database Schema for AI-Powered Resume Parser & Scoring Engine
-- Includes pgvector extension setup for vector similarity search

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- Job Descriptions Table
CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    location VARCHAR(100),
    min_experience_years INT DEFAULT 0,
    required_skills TEXT[] DEFAULT '{}',
    description TEXT NOT NULL,
    embedding vector(1536), -- Vector embedding from OpenRouter / OpenAI
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Candidates & Parsed Resume Data Table
CREATE TABLE candidates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    linkedin_url VARCHAR(255),
    github_url VARCHAR(255),
    gdrive_link VARCHAR(500),
    file_name VARCHAR(255),
    raw_text TEXT,
    years_experience NUMERIC(4,1) DEFAULT 0,
    skills TEXT[] DEFAULT '{}',
    education JSONB DEFAULT '[]',
    work_history JSONB DEFAULT '[]',
    embedding vector(1536), -- Resume vector embedding
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Candidate Job Scores Table (Pinecone / Vector Search Cache & Scoring Matrix)
CREATE TABLE candidate_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    cosine_similarity NUMERIC(5,4) NOT NULL, -- Range 0.0000 to 1.0000
    overall_match_score INT NOT NULL,        -- Range 0 to 100
    technical_skill_score INT NOT NULL,
    experience_score INT NOT NULL,
    soft_skill_score INT NOT NULL,
    education_score INT NOT NULL,
    matched_skills TEXT[] DEFAULT '{}',
    missing_skills TEXT[] DEFAULT '{}',
    ai_rationale TEXT,
    suggested_interview_questions TEXT[] DEFAULT '{}',
    scored_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_candidate_job UNIQUE (candidate_id, job_id)
);

-- Indexes for performance
CREATE INDEX idx_candidates_gdrive ON candidates(gdrive_link);
CREATE INDEX idx_scores_overall ON candidate_scores(overall_match_score DESC);
CREATE INDEX idx_jobs_embedding ON jobs USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX idx_candidates_embedding ON candidates USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
