import { Candidate, JobDescription, CandidateScore, SkillMatchDetail } from '../types';
import * as supabaseApi from './supabaseApi';

/**
 * Semantic concept clusters so related skills & phrasing share vector dimensions
 * and match by meaning rather than naive literal substrings.
 */
const SEMANTIC_CONCEPT_CLUSTERS: Array<{ cluster: string; terms: string[] }> = [
  { cluster: 'react', terms: ['react', 'react.js', 'reactjs', 'jsx', 'tsx', 'hooks', 'next.js', 'nextjs', 'redux', 'zustand', 'context api'] },
  { cluster: 'typescript', terms: ['typescript', 'ts', 'type safety', 'typed javascript'] },
  { cluster: 'javascript', terms: ['javascript', 'js', 'es6', 'es6+', 'ecmascript', 'dom', 'vanilla js', 'typescript'] },
  { cluster: 'html', terms: ['html', 'html5', 'semantic html', 'web markup', 'jsx', 'accessibility', 'a11y'] },
  { cluster: 'css', terms: ['css', 'css3', 'scss', 'sass', 'less', 'flexbox', 'css grid', 'styling', 'styled-components', 'css modules'] },
  { cluster: 'tailwind', terms: ['tailwind', 'tailwind css', 'tailwindcss', 'utility-first css'] },
  { cluster: 'bootstrap', terms: ['bootstrap', 'react-bootstrap', 'material ui', 'mui', 'chakra ui', 'shadcn'] },
  { cluster: 'responsive', terms: ['responsive', 'responsive design', 'responsive web design', 'mobile-first', 'media queries', 'cross-browser', 'tailwind', 'bootstrap', 'flexbox'] },
  { cluster: 'git', terms: ['git', 'github', 'gitlab', 'bitbucket', 'version control', 'pull requests'] },
  { cluster: 'rest_api', terms: ['rest', 'rest api', 'restful', 'api integration', 'http', 'fetch', 'axios', 'json', 'postman', 'web api'] },
  { cluster: 'graphql', terms: ['graphql', 'apollo', 'relay', 'schema'] },
  { cluster: 'nodejs', terms: ['node', 'node.js', 'nodejs', 'express', 'express.js', 'nestjs', 'npm', 'vite', 'webpack'] },
  { cluster: 'python', terms: ['python', 'fastapi', 'django', 'flask', 'pandas', 'numpy', 'pydantic'] },
  { cluster: 'sql_db', terms: ['postgresql', 'postgres', 'sql', 'mysql', 'sqlite', 'supabase', 'prisma', 'rdbms'] },
  { cluster: 'nosql_db', terms: ['mongodb', 'mongoose', 'nosql', 'redis', 'firebase', 'firestore', 'dynamodb'] },
  { cluster: 'vector_ai', terms: ['pinecone', 'pgvector', 'vector search', 'vector database', 'embeddings', 'cosine similarity', 'rag', 'semantic search', 'weaviate', 'qdrant'] },
  { cluster: 'llm_ai', terms: ['openrouter', 'openai', 'llm', 'langchain', 'claude', 'gpt', 'prompt engineering', 'ai', 'machine learning', 'pytorch'] },
  { cluster: 'devops_cloud', terms: ['docker', 'kubernetes', 'aws', 'gcp', 'azure', 'vercel', 'render', 'ci/cd', 'github actions', 'linux'] },
  { cluster: 'testing', terms: ['jest', 'vitest', 'cypress', 'playwright', 'react testing library', 'unit testing', 'e2e'] },
  { cluster: 'frontend_perf', terms: ['web vitals', 'lighthouse', 'performance', 'state management', 'figma', 'ui/ux', 'design system', 'micro-frontends'] }
];

function normalizeSkillPhrase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.,;:!?]+$/g, '')
    .replace(/^(basic|strong|solid|good|proficiency in|knowledge of|experience with|familiarity with|integration)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandSkillToTerms(skill: string): string[] {
  const cleaned = normalizeSkillPhrase(skill);
  const parenStripped = cleaned.replace(/\([^)]*\)/g, '').trim();
  const insideParens = Array.from(cleaned.matchAll(/\(([^)]+)\)/g)).map((m) => m[1].trim());
  const parts = cleaned
    .split(/\s*(?:\/|,|&|\band\b|\+)\s*/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 1);

  const candidates = Array.from(new Set([cleaned, parenStripped, ...insideParens, ...parts].filter(Boolean)));
  const expanded = new Set<string>(candidates);

  for (const cand of candidates) {
    for (const group of SEMANTIC_CONCEPT_CLUSTERS) {
      if (
        group.terms.some(
          (t) => t === cand || (cand.length >= 3 && (t.includes(cand) || cand.includes(t)))
        )
      ) {
        group.terms.forEach((t) => expanded.add(t));
      }
    }
  }

  return Array.from(expanded);
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termAppearsInText(textLower: string, term: string): boolean {
  if (!term || term.length < 2) return false;
  if (term.length <= 3) {
    const regex = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(term)}(?:$|[^a-z0-9])`, 'i');
    return regex.test(textLower);
  }
  return textLower.includes(term);
}

export function evaluateSkillsSemantically(
  requiredSkills: string[],
  candidate: Candidate
): {
  matchedSkills: string[];
  missingSkills: string[];
  details: SkillMatchDetail[];
} {
  const candidateSkillsLower = candidate.skills.map((s) => normalizeSkillPhrase(s));
  const candidateBodyLower = `${candidate.skills.join(' ')} \n ${candidate.rawText || ''} \n ${candidate.workHistory
    .map((w) => `${w.role} ${w.company} ${w.highlights.join(' ')}`)
    .join(' ')}`.toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const details: SkillMatchDetail[] = [];

  for (const reqSkill of requiredSkills) {
    const reqNormalized = normalizeSkillPhrase(reqSkill);
    const exactMatch = candidate.skills.find((cs) => {
      const csNorm = normalizeSkillPhrase(cs);
      return csNorm === reqNormalized || csNorm.includes(reqNormalized) || reqNormalized.includes(csNorm);
    });

    if (exactMatch) {
      matchedSkills.push(reqSkill);
      details.push({
        requiredSkill: reqSkill,
        matched: true,
        matchType: 'exact',
        evidence: `Listed directly in candidate skills (${exactMatch})`
      });
      continue;
    }

    const semanticTerms = expandSkillToTerms(reqSkill);
    const matchedSkillEntry = candidate.skills.find((cs, idx) => {
      const csNorm = candidateSkillsLower[idx];
      return semanticTerms.some((term) => termAppearsInText(csNorm, term));
    });

    if (matchedSkillEntry) {
      matchedSkills.push(reqSkill);
      details.push({
        requiredSkill: reqSkill,
        matched: true,
        matchType: 'semantic',
        evidence: `Semantically aligned with candidate skill "${matchedSkillEntry}"`
      });
      continue;
    }

    const matchedBodyTerm = semanticTerms.find((term) => termAppearsInText(candidateBodyLower, term));
    if (matchedBodyTerm) {
      matchedSkills.push(reqSkill);
      details.push({
        requiredSkill: reqSkill,
        matched: true,
        matchType: 'transferable',
        evidence: `Evidenced in resume content via "${matchedBodyTerm}"`
      });
      continue;
    }

    missingSkills.push(reqSkill);
    details.push({
      requiredSkill: reqSkill,
      matched: false,
      matchType: 'missing',
      evidence: 'Not found in listed skills or resume experience'
    });
  }

  return { matchedSkills, missingSkills, details };
}

/**
 * Calculates Cosine Similarity between two N-dimensional numerical vectors.
 */
export function calculateCosineSimilarity(vectorA: number[], vectorB: number[]): number {
  if (!Array.isArray(vectorA) || !Array.isArray(vectorB)) return 0;
  if (vectorA.length !== vectorB.length || vectorA.length === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    normA += vectorA[i] * vectorA[i];
    normB += vectorB[i] * vectorB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates a normalized 1536-dimensional semantic vector using concept clusters + word hashing.
 * Used synchronously or as offline fallback when OpenRouter embeddings are not yet loaded.
 */
export function generateTextEmbedding(text: string, dimensions = 1536): number[] {
  const normalizedText = (text || '').toLowerCase();
  const vector: number[] = new Array(dimensions).fill(0);

  // 1. Word token hashing into semantic dimensions
  const tokens = normalizedText
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  for (const token of tokens) {
    const h = stableHash(token);
    const idx1 = h % dimensions;
    const idx2 = (h * 31) % dimensions;
    vector[idx1] += 0.25;
    vector[idx2] += 0.15;
  }

  // 2. Semantic concept cluster projections (synonymous technologies share dimensions)
  SEMANTIC_CONCEPT_CLUSTERS.forEach((group, cIdx) => {
    const hits = group.terms.filter((term) => termAppearsInText(normalizedText, term)).length;
    if (hits > 0) {
      const weight = Math.min(2.4, 1.1 + hits * 0.35);
      const baseDim = (cIdx * 73) % dimensions;
      for (let offset = 0; offset < 8; offset++) {
        vector[(baseDim + offset) % dimensions] += weight * (1 - offset * 0.08);
      }
    }
  });

  // 3. L2 normalization
  const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (norm > 0) {
    for (let i = 0; i < dimensions; i++) {
      vector[i] = vector[i] / norm;
    }
  } else {
    vector[0] = 1;
  }

  return vector;
}

/**
 * Evaluates a Candidate against a Job Description using Vector Cosine Similarity
 * (Pinecone / OpenRouter 1536-dim embeddings / local concept vectors) + semantic skill matching.
 */
export function evaluateCandidateForJob(
  candidate: Candidate,
  job: JobDescription,
  cachedScore?: CandidateScore,
  pineconeCosine?: number
): CandidateScore {
  const hasRealCandidateEmb = Array.isArray(candidate.embedding) && candidate.embedding.length === 1536;
  const hasRealJobEmb = Array.isArray(job.embedding) && job.embedding.length === 1536;

  const candidateVector = hasRealCandidateEmb
    ? candidate.embedding!
    : generateTextEmbedding(candidate.rawText || candidate.skills.join(' '));
  const jobVector = hasRealJobEmb
    ? job.embedding!
    : generateTextEmbedding(`${job.title} ${job.description} ${job.requiredSkills.join(' ')}`);

  const localCosine = calculateCosineSimilarity(candidateVector, jobVector);
  const rawCosine = typeof pineconeCosine === 'number' ? pineconeCosine : localCosine;
  const clampedCosine = Math.max(0, Math.min(1, rawCosine));
  const cosineMatchPercent = Math.min(100, Math.max(35, Math.round(clampedCosine * 100 + 12)));

  // Use cached LLM semantic skill evaluation when present, otherwise run semantic concept graph
  const semanticEval = evaluateSkillsSemantically(job.requiredSkills, candidate);
  const hasCachedSemanticSkills =
    cachedScore &&
    Array.isArray(cachedScore.matchedSkills) &&
    Array.isArray(cachedScore.missingSkills) &&
    cachedScore.skillMatchDetails &&
    cachedScore.skillMatchDetails.length > 0;

  const matchedSkills = hasCachedSemanticSkills ? cachedScore!.matchedSkills : semanticEval.matchedSkills;
  const missingSkills = hasCachedSemanticSkills ? cachedScore!.missingSkills : semanticEval.missingSkills;
  const skillMatchDetails = hasCachedSemanticSkills
    ? cachedScore!.skillMatchDetails
    : semanticEval.details;

  const technicalSkillScore = Math.round(
    (matchedSkills.length / Math.max(1, job.requiredSkills.length)) * 100
  );
  const expRatio = candidate.yearsExperience / Math.max(1, job.minExperienceYears || 1);
  const experienceScore =
    job.minExperienceYears === 0 ? 95 : Math.min(100, Math.round(expRatio * 90));
  const educationScore = candidate.education && candidate.education.length > 0 ? 92 : 75;
  const softSkillScore = Math.min(100, Math.round(cosineMatchPercent * 0.45 + 52));

  const weights = job.weights || {
    technicalSkills: 40,
    experience: 30,
    softSkills: 15,
    education: 15
  };

  const overallMatchScore = Math.min(
    99,
    Math.round(
      technicalSkillScore * (weights.technicalSkills / 100) +
        experienceScore * (weights.experience / 100) +
        softSkillScore * (weights.softSkills / 100) +
        educationScore * (weights.education / 100)
    )
  );

  let rationale = `Candidate shows ${overallMatchScore >= 80 ? 'strong' : overallMatchScore >= 60 ? 'moderate' : 'partial'} alignment (${overallMatchScore}% overall fit). `;
  if (matchedSkills.length > 0) {
    rationale += `Semantic & skill matches (${matchedSkills.length}/${job.requiredSkills.length}): ${matchedSkills.slice(0, 5).join(', ')}. `;
  }
  if (missingSkills.length > 0) {
    rationale += `Remaining gaps to probe: ${missingSkills.slice(0, 3).join(', ')}.`;
  } else {
    rationale += `Satisfies all core role requirements.`;
  }

  const suggestedQuestions: string[] = [
    `Walk through a project you built using ${matchedSkills[0] || candidate.skills[0] || 'your core stack'} and the key architectural decisions you made.`,
    `How do you structure clean, maintainable code and handle API or state edge cases in production?`
  ];
  if (missingSkills.length > 0) {
    suggestedQuestions.push(
      `What is your familiarity with ${missingSkills[0]}, and how would you ramp up on it in this role?`
    );
  }

  const vectorSource: CandidateScore['vectorSource'] =
    typeof pineconeCosine === 'number'
      ? 'pinecone'
      : hasRealCandidateEmb && hasRealJobEmb
      ? 'openrouter-embedding'
      : 'local-semantic';

  return {
    id: cachedScore?.id || `score_${candidate.id}_${job.id}`,
    candidateId: candidate.id,
    jobId: job.id,
    cosineSimilarity: parseFloat(clampedCosine.toFixed(4)),
    overallMatchScore,
    subScores: {
      technical: technicalSkillScore,
      experience: experienceScore,
      softSkills: softSkillScore,
      education: educationScore
    },
    matchedSkills,
    missingSkills,
    skillMatchDetails,
    aiRationale: cachedScore?.aiRationale || rationale,
    suggestedInterviewQuestions:
      cachedScore?.suggestedInterviewQuestions && cachedScore.suggestedInterviewQuestions.length > 0
        ? cachedScore.suggestedInterviewQuestions
        : suggestedQuestions,
    scoredAt: cachedScore?.scoredAt || new Date().toISOString(),
    vectorSource
  };
}

export async function scoreCandidateForJob(
  candidate: Candidate,
  job: JobDescription
): Promise<CandidateScore> {
  const score = evaluateCandidateForJob(candidate, job);
  try {
    return await supabaseApi.upsertScore(score);
  } catch (error) {
    console.error('Failed to persist score:', error);
    return score;
  }
}
