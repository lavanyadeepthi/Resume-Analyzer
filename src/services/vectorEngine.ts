import { Candidate, JobDescription, CandidateScore, SkillMatchDetail } from '../types';
import * as supabaseApi from './supabaseApi';

export type EmbeddingKind = 'openai-dense' | 'legacy-hash' | 'local-concept' | 'none';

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
 * Semantic concept clusters used for 1536-dim local concept vector projection.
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

export function normalizeResumeText(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\uF0B7\uF0A7▪▸►➤❖●○■□✓✔]/g, '• ')
    .replace(/[–—−]/g, '-')
    .replace(/\bP\s+R\s+O\s+J\s+E\s+C\s+T\s+S\b/gi, 'PROJECTS')
    .replace(/\bS\s+K\s+I\s+L\s+L\s+S\b/gi, 'SKILLS')
    .replace(/\bE\s+X\s+P\s+E\s+R\s+I\s+E\s+N\s+C\s+E\b/gi, 'EXPERIENCE')
    .replace(/\bE\s+D\s+U\s+C\s+A\s+T\s+I\s+O\s+N\b/gi, 'EDUCATION')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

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

interface ProjectContextItem {
  name: string;
  technologies: string[];
  textLower: string;
}

export function isProjectWorkItem(
  item: { company?: string; role?: string; entryType?: string; technologies?: string[] },
  candidateYearsExperience = 0
): boolean {
  if (item.entryType === 'project') return true;
  if (/project|academic|personal|capstone|portfolio|mini\s+project/i.test(item.company || '')) return true;
  if (
    candidateYearsExperience === 0 &&
    item.company !== 'From Uploaded Resume' &&
    item.role !== 'Applicant Profile' &&
    !/intern/i.test(item.role || '')
  ) {
    return true;
  }
  return false;
}

function extractCandidateProjectContext(candidate: Candidate): ProjectContextItem[] {
  const projectItems: ProjectContextItem[] = [];

  for (const item of candidate.workHistory || []) {
    if (isProjectWorkItem(item, candidate.yearsExperience)) {
      const techs = Array.isArray(item.technologies) ? item.technologies : [];
      projectItems.push({
        name: item.role || item.company || 'Project',
        technologies: techs,
        textLower: `${item.role} ${item.company} ${techs.join(' ')} ${(item.highlights || []).join(' ')}`.toLowerCase()
      });
    }
  }

  return projectItems;
}

function findInProjectContext(projects: ProjectContextItem[], term: string): string | undefined {
  for (const proj of projects) {
    const techMatch = proj.technologies.find((t) => termAppearsInText(t.toLowerCase(), term));
    if (techMatch) {
      return `project "${proj.name}" (${techMatch})`;
    }
    if (termAppearsInText(proj.textLower, term)) {
      return `project "${proj.name}"`;
    }
  }
  return undefined;
}

/**
 * Extracts all technologies + summary text across candidate projects and work history
 * so vector embeddings strongly represent real project technologies.
 */
export function buildCandidateEmbeddingText(candidate: Candidate): string {
  const workAndProjectLines = (candidate.workHistory || []).map((w) => {
    const techPart =
      Array.isArray(w.technologies) && w.technologies.length > 0
        ? ` | Technologies: ${w.technologies.join(', ')}`
        : '';
    return `${w.role} (${w.company})${techPart}: ${(w.highlights || []).join('; ')}`;
  });

  return [
    candidate.fullName,
    `Skills: ${(candidate.skills || []).join(', ')}`,
    workAndProjectLines.length > 0 ? `Projects & Experience:\n${workAndProjectLines.join('\n')}` : '',
    candidate.rawText || ''
  ]
    .filter(Boolean)
    .join('\n');
}

interface EvaluatedSingleSkill {
  detail: SkillMatchDetail;
  weight: number;
}

function evaluateSingleRequiredSkill(
  reqSkill: string,
  candidateSkillsRaw: string[],
  candidateSkillsLower: string[],
  projects: ProjectContextItem[],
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

  // 1. Exact token match demonstrated directly in a project or its technologies
  for (const pt of primaryTerms) {
    const projEvidence = findInProjectContext(projects, pt);
    if (projEvidence) {
      return {
        weight: 1.0,
        detail: {
          requiredSkill: reqSkill,
          matched: true,
          matchType: 'exact',
          evidence: `Applied in ${projEvidence}`
        }
      };
    }
  }

  // 2. Exact token match in candidate's listed skills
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

  // 3. Exact token match demonstrated in work history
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

  // 4. Canonical synonym match in projects, listed skills, or full resume
  const allSearchTerms = splitSkillClause(reqSkill);
  for (const baseTerm of allSearchTerms) {
    const synonyms = getSynonymsForTerm(baseTerm);
    for (const syn of synonyms) {
      const projSyn = findInProjectContext(projects, syn);
      if (projSyn) {
        return {
          weight: 0.98,
          detail: {
            requiredSkill: reqSkill,
            matched: true,
            matchType: 'semantic',
            evidence: `Demonstrated in ${projSyn}`
          }
        };
      }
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

  // 5. Compound requirement partial check (e.g. "React & Node.js" where parts are distinct stacks)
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

  // 6. Directed implication (e.g., TypeScript -> JavaScript, Tailwind -> CSS/Responsive, Axios -> REST API)
  for (const baseTerm of primaryTerms) {
    const implications = getDirectedImplicationsForTerm(baseTerm);
    for (const imp of implications) {
      const projImp = findInProjectContext(projects, imp.term);
      if (projImp) {
        return {
          weight: imp.strength === 'semantic' ? 0.95 : 0.8,
          detail: {
            requiredSkill: reqSkill,
            matched: true,
            matchType: imp.strength,
            evidence: `Applied in ${projImp}`
          }
        };
      }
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
      evidence: 'No direct or semantic evidence found in resume skills or projects'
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
  const projects = extractCandidateProjectContext(candidate);
  const candidateWorkLower = candidate.workHistory
    .map((w) => `${w.role} ${w.company} ${(w.technologies || []).join(' ')} ${w.highlights.join(' ')}`)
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
      projects,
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
 * Classifies a 1536-dim vector into its exact source space so genuine OpenRouter
 * text-embedding-3-small vectors are never compared with legacy Math.sin hash vectors.
 */
export function detectEmbeddingKind(vector?: number[]): EmbeddingKind {
  if (!Array.isArray(vector) || vector.length !== 1536) return 'none';

  let min = Infinity;
  let maxAbs = 0;
  let negativeCount = 0;
  const absValues: number[] = new Array(vector.length);

  for (let i = 0; i < vector.length; i++) {
    const val = vector[i];
    if (val < min) min = val;
    if (val < -1e-6) negativeCount++;
    const a = Math.abs(val);
    absValues[i] = a;
    if (a > maxAbs) maxAbs = a;
  }

  if (min >= -1e-6) return 'local-concept';

  // Legacy Math.sin(seed) * 0.1 + 0.85 keyword-spike vectors have extreme spikes (>0.16)
  // while 90%+ of dimensions sit below 0.045. OpenAI text-embedding-3-small follows ~N(0, 0.0255)
  // with balanced +/- signs (35-65% negative) and smooth coordinates (p90 >= 0.04).
  absValues.sort((a, b) => a - b);
  const p90 = absValues[Math.floor(absValues.length * 0.9)];
  const negRatio = negativeCount / vector.length;

  if (maxAbs > 0.16 && p90 < 0.045) {
    return 'legacy-hash';
  }
  if (negRatio < 0.28 || negRatio > 0.72) {
    return 'legacy-hash';
  }

  return 'openai-dense';
}

/**
 * Returns true ONLY for genuine OpenAI/OpenRouter dense neural embeddings (never legacy Math.sin hashes).
 */
export function isDenseNeuralEmbedding(vector?: number[]): boolean {
  return detectEmbeddingKind(vector) === 'openai-dense';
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

function evaluateProjectExperienceAlignment(
  candidate: Candidate,
  job: JobDescription,
  skillMatchDetails: SkillMatchDetail[]
): number {
  const projects = extractCandidateProjectContext(candidate);
  const projectAppliedMatches = skillMatchDetails.filter(
    (d) => d.matched && /project/i.test(d.evidence)
  ).length;
  const matchedRatio =
    job.requiredSkills.length > 0
      ? skillMatchDetails.filter((d) => d.matched).length / job.requiredSkills.length
      : 0;
  const projectBoost =
    projects.length > 0
      ? Math.min(24, projects.length * 6 + projectAppliedMatches * 4)
      : Math.min(10, projectAppliedMatches * 3);

  if (job.minExperienceYears === 0) {
    // Entry-level / fresher roles evaluate practical project depth + matched technologies
    if (projects.length === 0 && candidate.yearsExperience === 0) {
      return Math.min(82, Math.max(45, Math.round(45 + matchedRatio * 35)));
    }
    return Math.min(98, Math.max(50, Math.round(58 + matchedRatio * 24 + projectBoost * 0.65)));
  }

  const expRatio = candidate.yearsExperience / Math.max(1, job.minExperienceYears);
  const baseYearsScore = Math.round(expRatio * 88);
  return Math.min(100, Math.max(25, baseYearsScore + Math.round(projectBoost * 0.5)));
}

function evaluateSoftSkillEvidence(candidate: Candidate, cosineMatchPercent: number): number {
  const body = `${candidate.workHistory.map((w) => `${w.role} ${w.highlights.join(' ')}`).join(' ')} ${candidate.rawText || ''}`.toLowerCase();
  const signals = [
    'architected', 'led', 'mentored', 'collaborated', 'cross-functional', 'agile', 'scrum',
    'code review', 'stakeholder', 'production', 'launched', 'designed', 'optimized', 'team', 'built', 'developed'
  ];
  const hitCount = signals.filter((s) => termAppearsInText(body, s)).length;
  const signalScore = Math.min(48, hitCount * 8);
  const semanticComponent = Math.round(cosineMatchPercent * 0.52);
  return Math.min(98, Math.max(20, signalScore + semanticComponent));
}

/**
 * Evaluates a Candidate against a Job Description consistently using matching-space Vector Similarity,
 * project & technology proof, and directed semantic skill evaluation.
 */
export function evaluateCandidateForJob(
  candidate: Candidate,
  job: JobDescription,
  cachedScore?: CandidateScore,
  pineconeCosine?: number
): CandidateScore {
  const candKind = detectEmbeddingKind(candidate.embedding);
  const jobKind = detectEmbeddingKind(job.embedding);

  // Only compare candidate.embedding & job.embedding directly if BOTH belong to genuine OpenRouter dense space
  // or BOTH belong to the exact same local-concept vector space (never mix legacy-hash vectors).
  const sameStoredSpace =
    (candKind === 'openai-dense' && jobKind === 'openai-dense') ||
    (candKind === 'local-concept' && jobKind === 'local-concept');

  const candidateLocalVec = generateTextEmbedding(buildCandidateEmbeddingText(candidate));
  const jobLocalVec = generateTextEmbedding(
    `${job.title}\nRequired Skills: ${job.requiredSkills.join(', ')}\n${job.description}`
  );

  const localCosine = sameStoredSpace
    ? calculateCosineSimilarity(candidate.embedding!, job.embedding!)
    : calculateCosineSimilarity(candidateLocalVec, jobLocalVec);

  const validPinecone =
    typeof pineconeCosine === 'number' &&
    pineconeCosine > 0.08 &&
    jobKind === 'openai-dense' &&
    !(pineconeCosine < 0.18 && localCosine > 0.35) &&
    !(sameStoredSpace && Math.abs(pineconeCosine - localCosine) > 0.25);

  const rawCosine = validPinecone ? pineconeCosine! : localCosine;
  const clampedCosine = Math.max(0, Math.min(1, rawCosine));
  const cosineMatchPercent = Math.round(clampedCosine * 100);

  // Semantic skill evaluation across skills list, work history, and projects + technologies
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

  // Merge local project evidence into cached skill evaluations so projects & tech stack are always credited
  const matchedSkills = cachedCoversCurrentJob
    ? Array.from(new Set([...cachedScore!.matchedSkills, ...semanticEval.matchedSkills]))
    : semanticEval.matchedSkills;
  const missingSkills = job.requiredSkills.filter((s) => !matchedSkills.includes(s));

  const skillMatchDetails: SkillMatchDetail[] = hasDetailedCache
    ? job.requiredSkills.map((req) => {
        const localDetail = semanticEval.details.find((d) => d.requiredSkill === req);
        const cachedDetail = cachedScore!.skillMatchDetails!.find((d) => d.requiredSkill === req);
        if (localDetail?.matched && /project/i.test(localDetail.evidence)) return localDetail;
        if (cachedDetail?.matched) return cachedDetail;
        return localDetail || cachedDetail || { requiredSkill: req, matched: false, matchType: 'missing', evidence: '' };
      })
    : cachedCoversCurrentJob
    ? job.requiredSkills.map((req) => {
        const localDetail = semanticEval.details.find((d) => d.requiredSkill === req);
        const isMatched = matchedSkills.includes(req);
        if (localDetail && localDetail.matched) return localDetail;
        return {
          requiredSkill: req,
          matched: isMatched,
          matchType: isMatched ? 'semantic' : 'missing',
          evidence: isMatched
            ? 'Verified by prior AI semantic assessment'
            : 'Not evidenced in skills or projects'
        };
      })
    : semanticEval.details;

  // Compute technical skill score from weighted skill & project mastery + semantic similarity
  const detailWeightSum = skillMatchDetails.reduce((acc, d) => {
    if (!d.matched) return acc;
    if (d.matchType === 'exact') return acc + 1.0;
    if (d.matchType === 'semantic') return acc + 0.94;
    return acc + 0.76;
  }, 0);

  const checklistSkillScore =
    job.requiredSkills.length > 0
      ? Math.round((detailWeightSum / job.requiredSkills.length) * 100)
      : cosineMatchPercent;

  // Normalize dense OpenAI cosine (~0.45–0.75 for strong matches) smoothly alongside local cosine
  const semanticSignal =
    sameStoredSpace && candKind === 'openai-dense'
      ? Math.min(100, Math.round(clampedCosine * 140))
      : cosineMatchPercent;

  const technicalSkillScore = Math.min(
    100,
    Math.round(checklistSkillScore * 0.8 + semanticSignal * 0.2)
  );

  const experienceScore = evaluateProjectExperienceAlignment(candidate, job, skillMatchDetails);
  const educationScore = evaluateEducationRelevance(candidate);
  const softSkillScore = evaluateSoftSkillEvidence(candidate, semanticSignal);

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

  if (matchedSkills.length === 0 && job.requiredSkills.length > 0) {
    overallMatchScore = Math.min(overallMatchScore, Math.max(12, Math.round(cosineMatchPercent * 0.6)));
  }

  overallMatchScore = Math.max(0, Math.min(99, overallMatchScore));

  let rationale = `Candidate shows ${
    overallMatchScore >= 80 ? 'strong' : overallMatchScore >= 60 ? 'moderate' : 'limited'
  } alignment (${overallMatchScore}% overall fit). `;
  if (matchedSkills.length > 0) {
    rationale += `Semantic & project-verified matches (${matchedSkills.length}/${job.requiredSkills.length}): ${matchedSkills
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
    : sameStoredSpace && candKind === 'openai-dense'
    ? 'openrouter-embedding'
    : 'local-semantic';

  const staleSkillCount = cachedScore ? cachedScore.matchedSkills.length : 0;
  const shouldUseUpdatedRationale =
    !cachedScore?.aiRationale || matchedSkills.length > staleSkillCount;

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
    aiRationale: shouldUseUpdatedRationale ? rationale : cachedScore!.aiRationale,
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
