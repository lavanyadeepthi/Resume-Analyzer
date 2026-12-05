import { supabase } from './supabaseClient';
import { Candidate, JobDescription, CandidateScore } from '../types';
import { INITIAL_JOBS } from '../data/mockJobs';
import { INITIAL_CANDIDATES } from '../data/mockCandidates';

const STORAGE_KEYS = {
  jobs: 'talentfit_jobs_v1',
  candidates: 'talentfit_candidates_v2',
  scores: 'talentfit_scores_v2',
  ownedCandidates: 'talentfit_owned_candidates_v1'
};

const DEFAULT_FAKE_PEERS = INITIAL_CANDIDATES.slice(0, 2);

export function getOwnedCandidateIds(): string[] {
  const list = readLocal<unknown>(STORAGE_KEYS.ownedCandidates, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
}

export function addOwnedCandidateId(id: string): string[] {
  const current = getOwnedCandidateIds();
  if (!id || current.includes(id)) return current;
  const next = [id, ...current];
  writeLocal(STORAGE_KEYS.ownedCandidates, next);
  return next;
}

export function removeOwnedCandidateId(id: string): string[] {
  const next = getOwnedCandidateIds().filter((item) => item !== id);
  writeLocal(STORAGE_KEYS.ownedCandidates, next);
  return next;
}

export type BackendMode = 'supabase' | 'local-fallback';

let currentBackendMode: BackendMode = 'supabase';
let lastBackendError: string | null = null;

export function getBackendStatus(): { mode: BackendMode; error: string | null } {
  return { mode: currentBackendMode, error: lastBackendError };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value?: string): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function parseVector(value: unknown): number[] | undefined {
  if (!value) return undefined;
  if (Array.isArray(value)) {
    return value.map(Number).filter((n) => !Number.isNaN(n));
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map(Number).filter((n) => !Number.isNaN(n));
      }
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function markFallback(err: unknown): void {
  currentBackendMode = 'local-fallback';
  if (err && typeof err === 'object' && 'message' in err) {
    lastBackendError = String((err as { message: unknown }).message);
  } else {
    lastBackendError = 'Supabase schema not initialized';
  }
}

function markSupabaseOk(): void {
  currentBackendMode = 'supabase';
  lastBackendError = null;
}

// Database table types
export interface DbCandidate {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  linkedin_url?: string;
  github_url?: string;
  gdrive_link?: string;
  file_name: string;
  raw_text: string;
  years_experience: number;
  skills: string[];
  education: Array<{ institution: string; degree: string; year: string }>;
  work_history: Array<{
    company: string;
    role: string;
    duration: string;
    highlights: string[];
    technologies?: string[];
    entryType?: 'work' | 'project';
  }>;
  embedding?: number[] | string;
  created_at: string;
}

export interface DbJob {
  id: string;
  title: string;
  department: string;
  location: string;
  min_experience_years: number;
  required_skills: string[];
  preferred_skills?: string[];
  weights?: {
    technicalSkills: number;
    experience: number;
    softSkills: number;
    education: number;
  };
  description: string;
  embedding?: number[] | string;
  created_at: string;
  updated_at: string;
}

export interface DbScore {
  id: string;
  candidate_id: string;
  job_id: string;
  cosine_similarity: number;
  overall_match_score: number;
  technical_skill_score: number;
  experience_score: number;
  soft_skill_score: number;
  education_score: number;
  matched_skills: string[];
  missing_skills: string[];
  ai_rationale: string;
  suggested_interview_questions: string[];
  scored_at: string;
}

function dbToCandidate(db: DbCandidate): Candidate {
  return {
    id: db.id,
    fullName: db.full_name,
    email: db.email || '',
    phone: db.phone || '',
    linkedInUrl: db.linkedin_url,
    githubUrl: db.github_url,
    gdriveLink: db.gdrive_link,
    fileName: db.file_name || 'Resume.pdf',
    rawText: db.raw_text || '',
    yearsExperience: Number(db.years_experience) || 0,
    skills: Array.isArray(db.skills) ? db.skills : [],
    education: Array.isArray(db.education) ? db.education : [],
    workHistory: Array.isArray(db.work_history) ? db.work_history : [],
    embedding: parseVector(db.embedding),
    createdAt: db.created_at
  };
}

function candidateToDb(cand: Partial<Candidate>, includeId = true): Partial<DbCandidate> {
  const payload: Partial<DbCandidate> = {
    full_name: cand.fullName,
    email: cand.email,
    phone: cand.phone,
    linkedin_url: cand.linkedInUrl,
    github_url: cand.githubUrl,
    gdrive_link: cand.gdriveLink,
    file_name: cand.fileName,
    raw_text: cand.rawText,
    years_experience: cand.yearsExperience,
    skills: cand.skills,
    education: cand.education,
    work_history: cand.workHistory,
    embedding: cand.embedding
  };

  if (includeId && isValidUuid(cand.id)) {
    payload.id = cand.id;
  }
  return payload;
}

function dbToJob(db: DbJob): JobDescription {
  return {
    id: db.id,
    title: db.title,
    department: db.department || 'Engineering',
    location: db.location || 'Remote',
    minExperienceYears: Number(db.min_experience_years) || 0,
    requiredSkills: Array.isArray(db.required_skills) ? db.required_skills : [],
    preferredSkills: Array.isArray(db.preferred_skills) ? db.preferred_skills : [],
    description: db.description,
    weights: db.weights || { technicalSkills: 40, experience: 30, softSkills: 15, education: 15 },
    embedding: parseVector(db.embedding)
  };
}

function jobToDb(job: Partial<JobDescription>, includeId = true): Partial<DbJob> {
  const payload: Partial<DbJob> = {
    title: job.title,
    department: job.department,
    location: job.location,
    min_experience_years: job.minExperienceYears,
    required_skills: job.requiredSkills,
    preferred_skills: job.preferredSkills || [],
    weights: job.weights,
    description: job.description,
    embedding: job.embedding
  };

  if (includeId && isValidUuid(job.id)) {
    payload.id = job.id;
  }
  return payload;
}

function dbToScore(db: DbScore): CandidateScore {
  return {
    id: db.id,
    candidateId: db.candidate_id,
    jobId: db.job_id,
    cosineSimilarity: Number(db.cosine_similarity),
    overallMatchScore: Number(db.overall_match_score),
    subScores: {
      technical: Number(db.technical_skill_score),
      experience: Number(db.experience_score),
      softSkills: Number(db.soft_skill_score),
      education: Number(db.education_score)
    },
    matchedSkills: Array.isArray(db.matched_skills) ? db.matched_skills : [],
    missingSkills: Array.isArray(db.missing_skills) ? db.missing_skills : [],
    aiRationale: db.ai_rationale || '',
    suggestedInterviewQuestions: Array.isArray(db.suggested_interview_questions)
      ? db.suggested_interview_questions
      : [],
    scoredAt: db.scored_at
  };
}

// Candidates API
export async function fetchCandidates(): Promise<Candidate[]> {
  try {
    const { data, error } = await supabase
      .from('candidates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    markSupabaseOk();

    if (data && data.length > 0) {
      let mapped = data.map(dbToCandidate);
      const hasAnyDemo = DEFAULT_FAKE_PEERS.some((demo) => mapped.some((c) => c.id === demo.id));

      if (!hasAnyDemo) {
        const insertedDemos: Candidate[] = [];
        for (const demo of DEFAULT_FAKE_PEERS) {
          const { data: ins, error: demoErr } = await supabase
            .from('candidates')
            .upsert(candidateToDb(demo), { onConflict: 'id' })
            .select()
            .single();
          if (!demoErr && ins) {
            insertedDemos.push(dbToCandidate(ins));
          }
        }
        mapped = [...mapped, ...(insertedDemos.length > 0 ? insertedDemos : DEFAULT_FAKE_PEERS)];
      }

      writeLocal(STORAGE_KEYS.candidates, mapped);
      return mapped;
    }

    // Seed 2 demo peer candidates into Supabase if table is empty
    const seeded: Candidate[] = [];
    for (const mockCand of DEFAULT_FAKE_PEERS) {
      const { data: inserted, error: seedErr } = await supabase
        .from('candidates')
        .upsert(candidateToDb(mockCand), { onConflict: 'id' })
        .select()
        .single();
      if (!seedErr && inserted) {
        seeded.push(dbToCandidate(inserted));
      }
    }
    if (seeded.length > 0) {
      writeLocal(STORAGE_KEYS.candidates, seeded);
      return seeded;
    }

    return readLocal(STORAGE_KEYS.candidates, DEFAULT_FAKE_PEERS);
  } catch (err) {
    markFallback(err);
    const local = readLocal(STORAGE_KEYS.candidates, DEFAULT_FAKE_PEERS);
    const missingDemos = DEFAULT_FAKE_PEERS.filter((d) => !local.some((c) => c.id === d.id));
    if (missingDemos.length > 0) {
      const merged = [...local, ...missingDemos];
      writeLocal(STORAGE_KEYS.candidates, merged);
      return merged;
    }
    return local;
  }
}

export async function createCandidate(candidate: Partial<Candidate>): Promise<Candidate> {
  const normalized: Candidate = {
    id: isValidUuid(candidate.id) ? candidate.id : generateUuid(),
    fullName: candidate.fullName || 'Unnamed Candidate',
    email: candidate.email || '',
    phone: candidate.phone || '',
    linkedInUrl: candidate.linkedInUrl,
    githubUrl: candidate.githubUrl,
    gdriveLink: candidate.gdriveLink,
    fileName: candidate.fileName || 'Resume.pdf',
    rawText: candidate.rawText || '',
    yearsExperience: candidate.yearsExperience ?? 0,
    skills: candidate.skills || [],
    education: candidate.education || [],
    workHistory: candidate.workHistory || [],
    embedding: candidate.embedding,
    createdAt: candidate.createdAt || new Date().toISOString()
  };

  // Always update local cache immediately
  const localList = readLocal<Candidate[]>(STORAGE_KEYS.candidates, DEFAULT_FAKE_PEERS);
  writeLocal(STORAGE_KEYS.candidates, [normalized, ...localList.filter((c) => c.id !== normalized.id)]);

  try {
    const { data, error } = await supabase
      .from('candidates')
      .insert(candidateToDb(normalized))
      .select()
      .single();

    if (error) throw error;
    markSupabaseOk();
    return dbToCandidate(data);
  } catch (err) {
    markFallback(err);
    return normalized;
  }
}

export async function deleteCandidate(id: string): Promise<void> {
  removeOwnedCandidateId(id);
  const localList = readLocal<Candidate[]>(STORAGE_KEYS.candidates, DEFAULT_FAKE_PEERS);
  writeLocal(STORAGE_KEYS.candidates, localList.filter((c) => c.id !== id));

  const localScores = readLocal<Record<string, CandidateScore>>(STORAGE_KEYS.scores, {});
  const cleanedScores = Object.fromEntries(
    Object.entries(localScores).filter(([, s]) => s.candidateId !== id)
  );
  writeLocal(STORAGE_KEYS.scores, cleanedScores);

  if (!isValidUuid(id)) return;

  try {
    const { error } = await supabase.from('candidates').delete().eq('id', id);
    if (error) throw error;
    markSupabaseOk();
  } catch (err) {
    markFallback(err);
  }
}

// Jobs API
export async function fetchJobs(): Promise<JobDescription[]> {
  try {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    markSupabaseOk();

    if (data && data.length > 0) {
      const mapped = data.map(dbToJob);
      writeLocal(STORAGE_KEYS.jobs, mapped);
      return mapped;
    }

    // Seed initial jobs into Supabase if table is empty
    const seeded: JobDescription[] = [];
    for (const mockJob of INITIAL_JOBS) {
      const { data: inserted, error: seedErr } = await supabase
        .from('jobs')
        .upsert(jobToDb(mockJob), { onConflict: 'id' })
        .select()
        .single();
      if (!seedErr && inserted) {
        seeded.push(dbToJob(inserted));
      }
    }
    if (seeded.length > 0) {
      writeLocal(STORAGE_KEYS.jobs, seeded);
      return seeded;
    }

    return readLocal(STORAGE_KEYS.jobs, INITIAL_JOBS);
  } catch (err) {
    markFallback(err);
    return readLocal(STORAGE_KEYS.jobs, INITIAL_JOBS);
  }
}

export async function createJob(job: Partial<JobDescription>): Promise<JobDescription> {
  const normalized: JobDescription = {
    id: isValidUuid(job.id) ? job.id : generateUuid(),
    title: job.title || 'Untitled Role',
    department: job.department || 'Engineering',
    location: job.location || 'Remote',
    minExperienceYears: job.minExperienceYears ?? 0,
    requiredSkills: job.requiredSkills || [],
    preferredSkills: job.preferredSkills || [],
    description: job.description || '',
    weights: job.weights || { technicalSkills: 40, experience: 30, softSkills: 15, education: 15 },
    embedding: job.embedding
  };

  const localList = readLocal<JobDescription[]>(STORAGE_KEYS.jobs, INITIAL_JOBS);
  writeLocal(STORAGE_KEYS.jobs, [normalized, ...localList.filter((j) => j.id !== normalized.id)]);

  try {
    const { data, error } = await supabase
      .from('jobs')
      .insert(jobToDb(normalized))
      .select()
      .single();

    if (error) throw error;
    markSupabaseOk();
    return dbToJob(data);
  } catch (err) {
    markFallback(err);
    return normalized;
  }
}

export async function updateJobEmbedding(id: string, embedding: number[]): Promise<void> {
  const localList = readLocal<JobDescription[]>(STORAGE_KEYS.jobs, INITIAL_JOBS);
  writeLocal(
    STORAGE_KEYS.jobs,
    localList.map((j) => (j.id === id ? { ...j, embedding } : j))
  );

  if (!isValidUuid(id)) return;

  try {
    const { error } = await supabase.from('jobs').update({ embedding }).eq('id', id);
    if (error) throw error;
    markSupabaseOk();
  } catch (err) {
    markFallback(err);
  }
}

export async function deleteJob(id: string): Promise<void> {
  const localList = readLocal<JobDescription[]>(STORAGE_KEYS.jobs, INITIAL_JOBS);
  writeLocal(STORAGE_KEYS.jobs, localList.filter((j) => j.id !== id));

  const localScores = readLocal<Record<string, CandidateScore>>(STORAGE_KEYS.scores, {});
  const cleanedScores = Object.fromEntries(
    Object.entries(localScores).filter(([, s]) => s.jobId !== id)
  );
  writeLocal(STORAGE_KEYS.scores, cleanedScores);

  if (!isValidUuid(id)) return;

  try {
    const { error } = await supabase.from('jobs').delete().eq('id', id);
    if (error) throw error;
    markSupabaseOk();
  } catch (err) {
    markFallback(err);
  }
}

// Scores API
export async function fetchScoresForJob(jobId: string): Promise<CandidateScore[]> {
  const localScores = readLocal<Record<string, CandidateScore>>(STORAGE_KEYS.scores, {});
  const localForJob = Object.values(localScores).filter((s) => s.jobId === jobId);

  if (!isValidUuid(jobId)) return localForJob;

  try {
    const { data, error } = await supabase
      .from('candidate_scores')
      .select('*')
      .eq('job_id', jobId)
      .order('overall_match_score', { ascending: false });

    if (error) throw error;
    markSupabaseOk();
    const mapped = (data || []).map(dbToScore);
    const merged = { ...localScores };
    mapped.forEach((s) => {
      merged[`${s.candidateId}_${s.jobId}`] = s;
    });
    writeLocal(STORAGE_KEYS.scores, merged);
    return mapped;
  } catch (err) {
    markFallback(err);
    return localForJob;
  }
}

export async function upsertScore(score: CandidateScore): Promise<CandidateScore> {
  const localScores = readLocal<Record<string, CandidateScore>>(STORAGE_KEYS.scores, {});
  localScores[`${score.candidateId}_${score.jobId}`] = score;
  writeLocal(STORAGE_KEYS.scores, localScores);

  if (!isValidUuid(score.candidateId) || !isValidUuid(score.jobId)) {
    return score;
  }

  try {
    const { data, error } = await supabase
      .from('candidate_scores')
      .upsert(
        {
          candidate_id: score.candidateId,
          job_id: score.jobId,
          cosine_similarity: score.cosineSimilarity,
          overall_match_score: score.overallMatchScore,
          technical_skill_score: score.subScores.technical,
          experience_score: score.subScores.experience,
          soft_skill_score: score.subScores.softSkills,
          education_score: score.subScores.education,
          matched_skills: score.matchedSkills,
          missing_skills: score.missingSkills,
          ai_rationale: score.aiRationale,
          suggested_interview_questions: score.suggestedInterviewQuestions,
          scored_at: score.scoredAt || new Date().toISOString()
        },
        {
          onConflict: 'candidate_id,job_id'
        }
      )
      .select()
      .single();

    if (error) throw error;
    markSupabaseOk();
    return dbToScore(data);
  } catch (err) {
    markFallback(err);
    return score;
  }
}

export async function searchCandidatesByEmbedding(
  queryEmbedding: number[],
  matchCount = 10
): Promise<Array<{ id: string; fullName: string; similarity: number }>> {
  try {
    const { data, error } = await supabase.rpc('match_candidates', {
      query_embedding: queryEmbedding,
      match_count: matchCount
    });
    if (error) throw error;
    markSupabaseOk();
    return (data || []).map((row: { id: string; full_name: string; similarity: number }) => ({
      id: row.id,
      fullName: row.full_name,
      similarity: Number(row.similarity)
    }));
  } catch {
    return [];
  }
}
