import { Candidate, JobDescription, CandidateScore, SkillMatchDetail } from '../types';
import * as supabaseApi from './supabaseApi';

/**
 * Strictly synonymous names for the same technology (safe for bidirectional matching).
 */
const CANONICAL_SYNONYM_GROUPS: string[][] = [
  ['react', 'react.js', 'reactjs'],
  ['typescript', 'ts'],
  ['javascript', 'js', 'es6', 'es6+', 'ecmascript'],
  ['html', 'html5', 'semantic html', 'web markup'],
  ['css', 'css3', 'cascading style sheets'],
  ['tailwind', 'tailwind css', 'tailwindcss', 'utility-first css'],
  ['bootstrap', 'react-bootstrap'],
  ['material ui', 'mui'],
  ['responsive design', 'responsive web design', 'mobile-first', 'media queries', 'cross-browser'],
  ['git', 'version control'],
  ['github', 'gitlab', 'bitbucket'],
  ['rest api', 'restful api', 'restful apis', 'rest apis', 'restful', 'rest', 'web api', 'http api', 'api integration'],
  ['graphql', 'apollo graphql', 'apollo'],
  ['node', 'node.js', 'nodejs', 'node js'],
  ['express', 'express.js', 'expressjs'],
  ['next.js', 'nextjs', 'next js'],
  ['postgresql', 'postgres', 'psql'],
  ['sql', 'rdbms', 'relational database'],
  ['mongodb', 'mongoose'],
  ['vector search', 'vector database', 'vector db', 'pinecone', 'pgvector', 'qdrant', 'weaviate', 'chromadb', 'semantic search', 'cosine similarity'],
  ['llm', 'large language model', 'openrouter', 'openai', 'openai api', 'langchain', 'rag', 'retrieval-augmented generation', 'prompt engineering'],
  ['state management', 'redux', 'zustand', 'context api', 'recoil', 'mobx', 'tanstack query', 'react query'],
  ['web vitals', 'core web vitals', 'lighthouse', 'web performance', 'frontend performance'],
  ['ci/cd', 'github actions', 'gitlab ci', 'jenkins'],
  ['testing', 'unit testing', 'jest', 'vitest', 'react testing library', 'cypress', 'playwright', 'e2e'],
  ['docker', 'containerization'],
  ['kubernetes', 'k8s'],
  ['aws', 'amazon web services'],
  ['gcp', 'google cloud', 'google cloud platform']
];

/**
 * Directed practical implications: if a candidate demonstrates `impliedBy`,
 * it provides transferable/semantic evidence for `target` — NEVER the reverse.
 */
const DIRECTED_IMPLICATIONS: Array<{ target: string[]; impliedBy: string[]; strength: 'semantic' | 'transferable' }> = [
  {
    target: ['javascript', 'js', 'es6', 'es6+', 'ecmascript'],
    impliedBy: ['typescript', 'tsx', 'react', 'react.js', 'reactjs', 'next.js', 'nextjs', 'node.js', 'nodejs', 'vue', 'angular', 'express'],
    strength: 'semantic'
  },
  {
    target: ['html', 'html5', 'semantic html'],
    impliedBy: ['jsx', 'tsx', 'react', 'react.js', 'next.js', 'vue', 'angular', 'dom'],
    strength: 'transferable'
  },
  {
    target: ['css', 'css3'],
    impliedBy: ['tailwind', 'tailwind css', 'tailwindcss', 'bootstrap', 'scss', 'sass', 'less', 'styled-components', 'css modules', 'material ui', 'mui', 'chakra ui', 'shadcn', 'flexbox', 'css grid'],
    strength: 'semantic'
  },
  {
    target: ['responsive design', 'responsive web design'],
    impliedBy: ['tailwind', 'tailwind css', 'tailwindcss', 'bootstrap', 'flexbox', 'css grid', 'media queries', 'material ui', 'chakra ui', 'shadcn'],
    strength: 'transferable'
  },
  {
    target: ['rest api', 'restful api', 'api integration'],
    impliedBy: ['axios', 'fetch', 'express', 'express.js', 'nestjs', 'fastapi', 'django rest', 'postman', 'swagger', 'openapi', 'microservices'],
    strength: 'transferable'
  },
  {
    target: ['git'],
    impliedBy: ['github', 'gitlab', 'bitbucket', 'pull requests', 'github actions'],
    strength: 'semantic'
  },
  {
    target: ['react', 'react.js', 'reactjs'],
    impliedBy: ['next.js', 'nextjs', 'gatsby', 'react native', 'redux', 'react router'],
    strength: 'semantic'
  },
  {
    target: ['node.js', 'nodejs'],
    impliedBy: ['express', 'express.js', 'nestjs', 'fastify'],
    strength: 'semantic'
  },
  {
    target: ['sql', 'rdbms'],
    impliedBy: ['postgresql', 'postgres', 'mysql', 'sqlite', 'supabase', 'prisma', 'typeorm'],
    strength: 'semantic'
  },
  {
    target: ['python'],
    impliedBy: ['fastapi', 'django', 'flask', 'pytorch', 'pandas', 'numpy'],
    strength: 'semantic'
  },
  {
    target: ['vector search', 'embeddings'],
    impliedBy: ['pinecone', 'pgvector', 'qdrant', 'weaviate', 'chromadb', 'rag'],
    strength: 'semantic'
  },
  {
    target: ['state management'],
    impliedBy: ['redux', 'zustand', 'context api', 'recoil', 'mobx', 'tanstack query', 'react query'],
    strength: 'semantic'
  }
];

/**
 * Semantic concept clusters used strictly for 1536-dim fallback vector projection.
 */
const SEMANTIC_CONCEPT_CLUSTERS: Array<{ cluster: string; terms: string[] }> = [
  { cluster: 'react', terms: ['react', 'react.js', 'reactjs', 'jsx', 'tsx', 'hooks', 'next.js', 'nextjs', 'redux', 'zustand'] },
  { cluster: 'typescript', terms: ['typescript', 'ts', 'tsx', 'type safety'] },
  { cluster: 'javascript', terms: ['javascript', 'js', 'es6', 'es6+', 'ecmascript', 'dom'] },
  { cluster: 'html', terms: ['html', 'html5', 'semantic html', 'web markup', 'accessibility', 'a11y'] },
  { cluster: 'css', terms: ['css', 'css3', 'scss', 'sass', 'flexbox', 'css grid', 'styled-components', 'tailwind', 'bootstrap'] },
  { cluster: 'responsive', terms: ['responsive design', 'responsive web design', 'mobile-first', 'media queries', 'cross-browser'] },
  { cluster: 'git', terms: ['git', 'github', 'gitlab', 'bitbucket', 'version control', 'pull requests'] },
  { cluster: 'rest_api', terms: ['rest api', 'restful', 'api integration', 'http', 'fetch', 'axios', 'json', 'postman'] },
  { cluster: 'graphql', terms: ['graphql', 'apollo', 'relay'] },
  { cluster: 'nodejs', terms: ['node.js', 'nodejs', 'express', 'express.js', 'nestjs', 'npm', 'vite'] },
  { cluster: 'python', terms: ['python', 'fastapi', 'django', 'flask', 'pandas', 'numpy'] },
  { cluster: 'sql_db', terms: ['postgresql', 'postgres', 'sql', 'mysql', 'sqlite', 'supabase', 'prisma'] },
  { cluster: 'nosql_db', terms: ['mongodb', 'mongoose', 'nosql', 'redis', 'firebase', 'firestore'] },
  { cluster: 'vector_ai', terms: ['pinecone', 'pgvector', 'vector search', 'vector database', 'embeddings', 'cosine similarity', 'rag', 'semantic search'] },
  { cluster: 'llm_ai', terms: ['openrouter', 'openai', 'llm', 'langchain', 'claude', 'gpt', 'prompt engineering', 'machine learning', 'pytorch'] },
  { cluster: 'devops_cloud', terms: ['docker', 'kubernetes', 'aws', 'gcp', 'azure', 'vercel', 'render', 'ci/cd', 'github actions', 'linux'] },
  { cluster: 'testing', terms: ['jest', 'vitest', 'cypress', 'playwright', 'react testing library', 'unit testing', 'e2e'] },
  { cluster: 'frontend_perf', terms: ['web vitals', 'lighthouse', 'state management', 'figma', 'ui/ux', 'design system'] }
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks whether a term appears as a whole token/phrase (never matching "java" inside "javascript"
 * or "rest" inside "interested" or "less" inside "serverless").
 */
export function termAppearsInText(textLower: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (!clean || clean.length < 2) return false;
  const regex = new RegExp(`(?:^|[^a-z0-9+#])${escapeRegex(clean)}(?:$|[^a-z0-9+#])`, 'i');
  return regex.test(textLower);
}

function normalizeSkillPhrase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.,;:!?]+$/g, '')
    .replace(
      /^(?:basic|strong|solid|good|excellent|deep|proficiency in|proficient in|knowledge of|working knowledge of|experience with|experience in|familiarity with|hands-on|integration|using)\s+/i,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function getSynonymsForTerm(term: string): string[] {
  const result = new Set<string>([term]);
  for (const group of CANONICAL_SYNONYM_GROUPS) {
    if (group.includes(term)) {
      group.forEach((g) => result.add(g));
    }
  }
  return Array.from(result);
}

function getDirectedImplicationsForTerm(term: string): Array<{ term: string; strength: 'semantic' | 'transferable' }> {
  const synonyms = getSynonymsForTerm(term);
  const implications: Array<{ term: string; strength: 'semantic' | 'transferable' }> = [];
  const seen = new Set<string>();

  for (const rule of DIRECTED_IMPLICATIONS) {
    const matchesTarget = rule.target.some((t) => synonyms.includes(t));
    if (matchesTarget) {
      for (const imp of rule.impliedBy) {
        if (!seen.has(imp)) {
          seen.add(imp);
          implications.push({ term: imp, strength: rule.strength });
        }
      }
    }
  }

  return implications;
}

function splitSkillClause(rawSkill: string): string[] {
  const cleaned = normalizeSkillPhrase(rawSkill);
  const parenStripped = normalizeSkillPhrase(cleaned.replace(/\([^)]*\)/g, ''));
  const insideParens = Array.from(cleaned.matchAll(/\(([^)]+)\)/g)).map((m) => normalizeSkillPhrase(m[1]));

  const splitCandidates = cleaned
    .split(/\s*(?:\/|,|&|\band\b|\+)\s*/i)
    .map((p) => normalizeSkillPhrase(p))
    .filter((p) => p.length >= 2);

  return Array.from(new Set([cleaned, parenStripped, ...insideParens, ...splitCandidates].filter(Boolean)));
}

function findInCandidateSkills(candidateSkillsLower: string[], candidateSkillsRaw: string[], term: string): string | undefined {
  const idx = candidateSkillsLower.findIndex((cs) => cs === term || termAppearsInText(cs, term));
  return idx >= 0 ? candidateSkillsRaw[idx] : undefined;
}

interface EvaluatedSingleSkill {
  detail: SkillMatchDetail;
  weight: number;
}

function evaluateSingleRequiredSkill(
  reqSkill: string,
  candidateSkillsRaw: string[],
  candidateSkillsLower: string[],
  candidateWorkLower: string,
  candidateBodyLower: string
): EvaluatedSingleSkill {
  const cleaned = normalizeSkillPhrase(reqSkill);
  const parenStripped = normalizeSkillPhrase(cleaned.replace(/\([^)]*\)/g, ''));
  const subParts = cleaned
    .split(/\s*(?:\/|,|&|\band\b|\+)\s*/i)
    .map((p) => normalizeSkillPhrase(p))
    .filter((p) => p.length >= 2);

  const primaryTerms = Array.from(new Set([cleaned, parenStripped].filter(Boolean)));

  // 1. Exact token match in candidate's listed skills
  for (const pt of primaryTerms) {
    const listed = findInCandidateSkills(candidateSkillsLower, candidateSkillsRaw, pt);
    if (listed) {
      return {
        weight: 1.0,
        detail: {
          requiredSkill: reqSkill,
          matched: true,
          matchType: 'exact',
          evidence: `Listed in candidate skills (${listed})`
        }
      };
    }
  }

  // 2. Exact token match demonstrated in work history / projects
  for (const pt of primaryTerms) {
    if (termAppearsInText(candidateWorkLower, pt)) {
      return {
        weight: 1.0,
        detail: {
          requiredSkill: reqSkill,
          matched: true,
          matchType: 'exact',
          evidence: `Demonstrated directly in work/project history (${pt})`
        }
      };
    }
  }

  // 3. Canonical synonym match in listed skills or full resume
  const allSearchTerms = splitSkillClause(reqSkill);
  for (const baseTerm of allSearchTerms) {
    const synonyms = getSynonymsForTerm(baseTerm);
    for (const syn of synonyms) {
      const listedSyn = findInCandidateSkills(candidateSkillsLower, candidateSkillsRaw, syn);
      if (listedSyn) {
        return {
          weight: 0.95,
          detail: {
            requiredSkill: reqSkill,
            matched: true,
            matchType: 'semantic',
            evidence: `Matched via canonical equivalent "${listedSyn}"`
          }
        };
      }
      if (termAppearsInText(candidateBodyLower, syn)) {
        return {
          weight: 0.9,
          detail: {
            requiredSkill: reqSkill,
            matched: true,
            matchType: 'semantic',
            evidence: `Evidenced in resume context via "${syn}"`
          }
        };
      }
    }
  }

  // 4. Compound requirement partial check (e.g. "React & Node.js" where parts are distinct stacks)
  if (subParts.length > 1) {
    const matchedParts: string[] = [];
    for (const part of subParts) {
      const partSyns = getSynonymsForTerm(part);
      if (partSyns.some((syn) => termAppearsInText(candidateBodyLower, syn))) {
        matchedParts.push(part);
      }
    }
    if (matchedParts.length === subParts.length) {
      return {
        weight: 0.95,
        detail: {
          requiredSkill: reqSkill,
          matched: true,
          matchType: 'semantic',
          evidence: `All parts evidenced (${matchedParts.join(', ')})`
        }
      };
    }
    if (matchedParts.length > 0) {
      const ratio = matchedParts.length / subParts.length;
      return {
        weight: Math.max(0.6, ratio),
        detail: {
          requiredSkill: reqSkill,
          matched: true,
          matchType: 'transferable',
          evidence: `Partial match (${matchedParts.join(', ')} of ${subParts.join(' & ')})`
        }
      };
    }
  }

  // 5. Directed implication (e.g., TypeScript -> JavaScript, Tailwind -> CSS/Responsive, Axios -> REST API)
  for (const baseTerm of primaryTerms) {
    const implications = getDirectedImplicationsForTerm(baseTerm);
    for (const imp of implications) {
      const listedImp = findInCandidateSkills(candidateSkillsLower, candidateSkillsRaw, imp.term);
      if (listedImp) {
        return {
          weight: imp.strength === 'semantic' ? 0.9 : 0.75,
          detail: {
            requiredSkill: reqSkill,
            matched: true,
            matchType: imp.strength,
            evidence: `Demonstrated via related skill "${listedImp}"`
          }
        };
      }
      if (termAppearsInText(candidateBodyLower, imp.term)) {
        return {
          weight: imp.strength === 'semantic' ? 0.85 : 0.7,
          detail: {
            requiredSkill: reqSkill,
            matched: true,
            matchType: imp.strength,
            evidence: `Demonstrated in resume via "${imp.term}"`
          }
        };
      }
    }
  }

  return {
    weight: 0,
    detail: {
      requiredSkill: reqSkill,
      matched: false,
      matchType: 'missing',
      evidence: 'No direct or semantic evidence found in resume skills or experience'
    }
  };
}

export function evaluateSkillsSemantically(
  requiredSkills: string[],
  candidate: Candidate
): {
  matchedSkills: string[];
  missingSkills: string[];
  details: SkillMatchDetail[];
  weightedScore: number;
} {
  const candidateSkillsLower = candidate.skills.map((s) => normalizeSkillPhrase(s));
  const candidateWorkLower = candidate.workHistory
    .map((w) => `${w.role} ${w.company} ${w.highlights.join(' ')}`)
    .join(' \n ')
    .toLowerCase();
  const candidateBodyLower = `${candidate.skills.join(' ')} \n ${candidateWorkLower} \n ${candidate.rawText || ''}`.toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const details: SkillMatchDetail[] = [];
  let weightSum = 0;

  for (const reqSkill of requiredSkills) {
    const evaluated = evaluateSingleRequiredSkill(
      reqSkill,
      candidate.skills,
      candidateSkillsLower,
      candidateWorkLower,
      candidateBodyLower
    );
    details.push(evaluated.detail);
    weightSum += evaluated.weight;
    if (evaluated.detail.matched) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const weightedScore =
    requiredSkills.length > 0 ? Math.round((weightSum / requiredSkills.length) * 100) : 0;

  return { matchedSkills, missingSkills, details, weightedScore };
}

/**
 * Dense neural embeddings (e.g. OpenAI text-embedding-3-small via OpenRouter) contain negative values,
 * whereas local sparse-concept vectors from generateTextEmbedding are strictly non-negative.
 * Prevents comparing incompatible vector spaces across candidates/sessions.
 */
export function isDenseNeuralEmbedding(vector?: number[]): boolean {
  if (!Array.isArray(vector) || vector.length !== 1536) return false;
  return vector.some((val) => val < -1e-6);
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
 */
export function generateTextEmbedding(text: string, dimensions = 1536): number[] {
  const normalizedText = (text || '').toLowerCase();
  const vector: number[] = new Array(dimensions).fill(0);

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

function evaluateEducationRelevance(candidate: Candidate): number {
  if (!candidate.education || candidate.education.length === 0) return 55;
  const eduText = candidate.education
    .map((e) => `${e.degree} ${e.institution}`)
    .join(' ')
    .toLowerCase();
  if (/(computer|software|engineering|artificial intelligence|data science|informatics|information technology|b\.?tech|m\.?tech|b\.?e\.?|mca|bca|b\.?s\.?|m\.?s\.?)/i.test(eduText)) {
    return 92;
  }
  return 78;
}

function evaluateSoftSkillEvidence(candidate: Candidate, cosineMatchPercent: number): number {
  const body = `${candidate.workHistory.map((w) => `${w.role} ${w.highlights.join(' ')}`).join(' ')} ${candidate.rawText || ''}`.toLowerCase();
  const signals = ['architected', 'led', 'mentored', 'collaborated', 'cross-functional', 'agile', 'scrum', 'code review', 'stakeholder', 'production', 'launched', 'designed', 'optimized', 'team'];
  const hitCount = signals.filter((s) => termAppearsInText(body, s)).length;
  const signalScore = Math.min(45, hitCount * 9);
  const semanticComponent = Math.round(cosineMatchPercent * 0.55);
  return Math.min(98, Math.max(15, signalScore + semanticComponent));
}

/**
 * Evaluates a Candidate against a Job Description consistently using matching-space Vector Similarity
 * and context-aware semantic skill evaluation. Never mixes incompatible vector spaces.
 */
export function evaluateCandidateForJob(
  candidate: Candidate,
  job: JobDescription,
  cachedScore?: CandidateScore,
  pineconeCosine?: number
): CandidateScore {
  const candDense = isDenseNeuralEmbedding(candidate.embedding);
  const jobDense = isDenseNeuralEmbedding(job.embedding);
  const hasRealCandidateEmb = Array.isArray(candidate.embedding) && candidate.embedding.length === 1536;
  const hasRealJobEmb = Array.isArray(job.embedding) && job.embedding.length === 1536;

  // Only compare candidate.embedding & job.embedding directly if BOTH belong to the same vector space.
  const sameStoredSpace = hasRealCandidateEmb && hasRealJobEmb && candDense === jobDense;

  const candidateLocalVec = generateTextEmbedding(
    `${candidate.rawText || ''} \n Skills: ${candidate.skills.join(', ')}`
  );
  const jobLocalVec = generateTextEmbedding(
    `${job.title}\nRequired Skills: ${job.requiredSkills.join(', ')}\n${job.description}`
  );

  const localCosine = sameStoredSpace
    ? calculateCosineSimilarity(candidate.embedding!, job.embedding!)
    : calculateCosineSimilarity(candidateLocalVec, jobLocalVec);

  // Only accept Pinecone cosine when consistent with the active vector space
  // (prevents OpenRouter vs local-hash mismatches from collapsing scores to ~0.1–0.2)
  const validPinecone =
    typeof pineconeCosine === 'number' &&
    pineconeCosine > 0.08 &&
    !(pineconeCosine < 0.18 && localCosine > 0.35) &&
    !(sameStoredSpace && Math.abs(pineconeCosine - localCosine) > 0.25);

  const rawCosine = validPinecone ? pineconeCosine! : localCosine;
  const clampedCosine = Math.max(0, Math.min(1, rawCosine));
  const cosineMatchPercent = Math.round(clampedCosine * 100);

  // Semantic skill evaluation (respect cached AI evaluation if it matches the current job's requiredSkills)
  const semanticEval = evaluateSkillsSemantically(job.requiredSkills, candidate);

  const cachedCoversCurrentJob =
    Boolean(cachedScore) &&
    Array.isArray(cachedScore!.matchedSkills) &&
    Array.isArray(cachedScore!.missingSkills) &&
    cachedScore!.matchedSkills.length + cachedScore!.missingSkills.length === job.requiredSkills.length &&
    job.requiredSkills.every(
      (s) => cachedScore!.matchedSkills.includes(s) || cachedScore!.missingSkills.includes(s)
    );

  const hasDetailedCache =
    cachedCoversCurrentJob &&
    Array.isArray(cachedScore!.skillMatchDetails) &&
    cachedScore!.skillMatchDetails.length > 0;

  const matchedSkills = cachedCoversCurrentJob ? cachedScore!.matchedSkills : semanticEval.matchedSkills;
  const missingSkills = cachedCoversCurrentJob ? cachedScore!.missingSkills : semanticEval.missingSkills;
  const skillMatchDetails: SkillMatchDetail[] = hasDetailedCache
    ? cachedScore!.skillMatchDetails!
    : cachedCoversCurrentJob
    ? job.requiredSkills.map((req) => {
        const localDetail = semanticEval.details.find((d) => d.requiredSkill === req);
        const isMatched = matchedSkills.includes(req);
        if (localDetail && localDetail.matched === isMatched) return localDetail;
        return {
          requiredSkill: req,
          matched: isMatched,
          matchType: isMatched ? 'semantic' : 'missing',
          evidence: isMatched
            ? 'Verified by prior AI semantic assessment'
            : 'Not evidenced in prior AI semantic assessment'
        };
      })
    : semanticEval.details;

  // Compute technical skill score from weighted skill match details + semantic vector grounding
  const detailWeightSum = skillMatchDetails.reduce((acc, d) => {
    if (!d.matched) return acc;
    if (d.matchType === 'exact') return acc + 1.0;
    if (d.matchType === 'semantic') return acc + 0.92;
    return acc + 0.72;
  }, 0);

  const checklistSkillScore =
    job.requiredSkills.length > 0
      ? Math.round((detailWeightSum / job.requiredSkills.length) * 100)
      : cosineMatchPercent;

  // Blend checklist mastery (80%) with overall JD-to-resume semantic similarity (20%)
  const technicalSkillScore = Math.min(
    100,
    Math.round(checklistSkillScore * 0.8 + cosineMatchPercent * 0.2)
  );

  const expRatio = candidate.yearsExperience / Math.max(1, job.minExperienceYears || 1);
  const experienceScore =
    job.minExperienceYears === 0
      ? matchedSkills.length > 0
        ? 95
        : 65
      : Math.min(100, Math.round(expRatio * 90));
  const educationScore = evaluateEducationRelevance(candidate);
  const softSkillScore = evaluateSoftSkillEvidence(candidate, cosineMatchPercent);

  const weights = job.weights || {
    technicalSkills: 40,
    experience: 30,
    softSkills: 15,
    education: 15
  };

  let overallMatchScore = Math.round(
    technicalSkillScore * (weights.technicalSkills / 100) +
      experienceScore * (weights.experience / 100) +
      softSkillScore * (weights.softSkills / 100) +
      educationScore * (weights.education / 100)
  );

  // Guardrail: off-domain resumes with 0 matched skills cannot get an inflated mid-tier score
  if (matchedSkills.length === 0 && job.requiredSkills.length > 0) {
    overallMatchScore = Math.min(overallMatchScore, Math.max(12, Math.round(cosineMatchPercent * 0.6)));
  }

  overallMatchScore = Math.max(0, Math.min(99, overallMatchScore));

  let rationale = `Candidate shows ${
    overallMatchScore >= 80 ? 'strong' : overallMatchScore >= 60 ? 'moderate' : 'limited'
  } alignment (${overallMatchScore}% overall fit). `;
  if (matchedSkills.length > 0) {
    rationale += `Semantic & skill matches (${matchedSkills.length}/${job.requiredSkills.length}): ${matchedSkills
      .slice(0, 5)
      .join(', ')}. `;
  } else {
    rationale += `No direct or semantic matches found against the ${job.requiredSkills.length} required skills. `;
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

  const vectorSource: CandidateScore['vectorSource'] = validPinecone
    ? 'pinecone'
    : sameStoredSpace && candDense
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
