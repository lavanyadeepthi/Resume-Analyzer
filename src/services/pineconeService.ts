import { ApiSettings, Candidate } from '../types';

export interface PineconeMatch {
  id: string;
  score: number;
}

/**
 * Upserts a candidate's 1536-dim semantic vector to Pinecone via /api/pinecone.
 * Gracefully no-ops when Pinecone is not configured or running in static dev mode.
 */
export async function upsertCandidateToPinecone(
  candidate: Candidate,
  settings: ApiSettings
): Promise<boolean> {
  if (!candidate.embedding || candidate.embedding.length === 0) return false;

  try {
    const res = await fetch('/api/pinecone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upsert',
        apiKey: settings.pineconeApiKey,
        indexName: settings.pineconeIndexName,
        id: candidate.id,
        values: candidate.embedding,
        metadata: {
          fullName: candidate.fullName,
          skills: candidate.skills,
          yearsExperience: candidate.yearsExperience
        }
      })
    });

    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean; configured?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

/**
 * Queries Pinecone for semantic cosine similarity scores against a 1536-dim job vector.
 */
export async function queryPineconeForJob(
  jobEmbedding: number[],
  settings: ApiSettings,
  topK = 100
): Promise<Record<string, number> | null> {
  if (!jobEmbedding || jobEmbedding.length === 0) return null;

  try {
    const res = await fetch('/api/pinecone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'query',
        apiKey: settings.pineconeApiKey,
        indexName: settings.pineconeIndexName,
        vector: jobEmbedding,
        topK
      })
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      configured?: boolean;
      matches?: PineconeMatch[];
    };

    if (!data.ok || !Array.isArray(data.matches)) return null;

    const scores: Record<string, number> = {};
    data.matches.forEach((m) => {
      if (m.id && typeof m.score === 'number') {
        scores[m.id] = m.score;
      }
    });
    return scores;
  } catch {
    return null;
  }
}
