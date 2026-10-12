-- PostgreSQL Database Schema for AI-Powered Resume Parser & Scoring Engine
-- Includes pgvector extension setup, RLS policies, and cosine similarity RPC

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- Job Descriptions Table
CREATE TABLE IF NOT EXISTS jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    department VARCHAR(100) DEFAULT 'Engineering',
    location VARCHAR(100) DEFAULT 'Remote',
    min_experience_years INT DEFAULT 0,
    required_skills TEXT[] DEFAULT '{}',
    preferred_skills TEXT[] DEFAULT '{}',
    weights JSONB DEFAULT '{"technicalSkills": 40, "experience": 30, "softSkills": 15, "education": 15}'::jsonb,
    description TEXT NOT NULL,
    embedding vector(1536),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Ensure columns exist if upgrading an existing table
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS preferred_skills TEXT[] DEFAULT '{}';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS weights JSONB DEFAULT '{"technicalSkills": 40, "experience": 30, "softSkills": 15, "education": 15}'::jsonb;

-- Candidates & Parsed Resume Data Table
CREATE TABLE IF NOT EXISTS candidates (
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
    education JSONB DEFAULT '[]'::jsonb,
    work_history JSONB DEFAULT '[]'::jsonb,
    embedding vector(1536),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Candidate Job Scores Table
CREATE TABLE IF NOT EXISTS candidate_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    cosine_similarity NUMERIC(6,4) NOT NULL,
    overall_match_score INT NOT NULL,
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

-- Trigger to keep jobs.updated_at current
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON jobs;
CREATE TRIGGER trg_jobs_updated_at
    BEFORE UPDATE ON jobs
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- Vector similarity RPC using pgvector cosine distance (<=>)
CREATE OR REPLACE FUNCTION match_candidates(
    query_embedding vector(1536),
    match_count INT DEFAULT 20
)
RETURNS TABLE (
    id UUID,
    full_name VARCHAR,
    similarity FLOAT
)
LANGUAGE sql STABLE AS $$
    SELECT
        c.id,
        c.full_name,
        1 - (c.embedding <=> query_embedding) AS similarity
    FROM candidates c
    WHERE c.embedding IS NOT NULL
    ORDER BY c.embedding <=> query_embedding
    LIMIT match_count;
$$;

-- Indexes for performance (HNSW works without pre-existing training rows)
CREATE INDEX IF NOT EXISTS idx_candidates_gdrive ON candidates(gdrive_link);
CREATE INDEX IF NOT EXISTS idx_scores_overall ON candidate_scores(overall_match_score DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_embedding ON jobs USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_candidates_embedding ON candidates USING hnsw (embedding vector_cosine_ops);

-- Row Level Security policies for client access via Supabase anon key
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public access to jobs" ON jobs;
CREATE POLICY "Allow public access to jobs" ON jobs FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access to candidates" ON candidates;
CREATE POLICY "Allow public access to candidates" ON candidates FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access to candidate_scores" ON candidate_scores;
CREATE POLICY "Allow public access to candidate_scores" ON candidate_scores FOR ALL USING (true) WITH CHECK (true);
