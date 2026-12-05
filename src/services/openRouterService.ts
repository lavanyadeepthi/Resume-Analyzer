import {
  ApiSettings,
  Candidate,
  EducationItem,
  JobDescription,
  SkillMatchDetail,
  WorkExperienceItem
} from '../types';
import { supabase } from './supabaseClient';
import {
  evaluateSkillsSemantically,
  generateTextEmbedding,
  isProjectWorkItem,
  normalizeResumeText,
  termAppearsInText
} from './vectorEngine';

export const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-4o-mini';

export const DEFAULT_API_SETTINGS: ApiSettings = {
  openRouterApiKey: import.meta.env.VITE_OPENROUTER_API_KEY || '',
  openRouterModel: DEFAULT_OPENROUTER_MODEL,
  pineconeApiKey: '',
  pineconeEnvironment: 'us-east-1-aws',
  pineconeIndexName: 'resume-embeddings-1536',
  useLiveApi: !!import.meta.env.VITE_OPENROUTER_API_KEY
};

export interface AiAnalysisResult {
  rationale: string;
  questions: string[];
  matchedSkills?: string[];
  missingSkills?: string[];
  skillMatchDetails?: SkillMatchDetail[];
  source: 'openrouter' | 'fallback';
  warning?: string;
}

const KNOWN_SKILLS = [
  'React', 'React.js', 'ReactJS', 'TypeScript', 'JavaScript', 'ES6', 'ES6+', 'HTML5', 'HTML', 'CSS3', 'CSS',
  'SCSS', 'Sass', 'Tailwind CSS', 'Tailwind', 'Bootstrap', 'Bootstrap 5', 'Material UI', 'MUI', 'Chakra UI', 'Shadcn',
  'Next.js', 'Redux', 'Redux Toolkit', 'Context API', 'Zustand', 'React Router', 'Vue', 'Angular', 'Svelte',
  'Node.js', 'Express', 'Express.js', 'NestJS', 'Python', 'FastAPI', 'Django', 'Flask', 'PostgreSQL', 'SQL',
  'MySQL', 'SQLite', 'Prisma', 'Supabase', 'MongoDB', 'Redis', 'Firebase', 'GraphQL', 'REST API', 'RESTful APIs',
  'RESTful', 'Fetch API', 'Axios', 'Postman', 'Swagger', 'WebSockets', 'JSON', 'JWT', 'OAuth',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Vercel', 'Netlify', 'Render', 'Linux', 'Git', 'GitHub', 'GitLab', 'CI/CD',
  'GitHub Actions', 'Vite', 'Webpack', 'OpenRouter', 'OpenAI API', 'LangChain', 'PyTorch', 'Vector Search', 'Pinecone',
  'pgvector', 'RAG', 'Jest', 'Vitest', 'Cypress', 'Playwright', 'Figma', 'Responsive Web Design',
  'Responsive Design', 'Responsive', 'Mobile-First', 'State Management', 'Web Vitals', 'OOP', 'Java', 'C++', 'C',
  'Data Structures', 'Algorithms'
];

const embeddingCache = new Map<string, number[]>();

function extractJsonObject<T = Record<string, unknown>>(raw: string): T | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Generates a real 1536-dimensional semantic embedding using OpenRouter `openai/text-embedding-3-small`.
 * Falls back to local semantic concept cluster vector if offline or key is absent.
 */
export async function generateSemanticEmbedding(
  text: string,
  settings?: ApiSettings
): Promise<number[]> {
  const cleanText = (text || '').trim().slice(0, 8000);
  if (!cleanText) return generateTextEmbedding('');

  const cacheKey = cleanText.slice(0, 200) + ':' + cleanText.length;
  const cached = embeddingCache.get(cacheKey);
  if (cached) return cached;

  const apiKey = settings?.openRouterApiKey?.trim() || import.meta.env.VITE_OPENROUTER_API_KEY || '';
  if (apiKey && (settings?.useLiveApi ?? true)) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'openai/text-embedding-3-small',
          input: cleanText
        })
      });

      if (res.ok) {
        const data = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
        const emb = data.data?.[0]?.embedding;
        if (Array.isArray(emb) && emb.length === 1536) {
          embeddingCache.set(cacheKey, emb);
          return emb;
        }
      }
    } catch {
      // Fall back to semantic concept cluster embedding
    }
  }

  const fallback = generateTextEmbedding(cleanText);
  embeddingCache.set(cacheKey, fallback);
  return fallback;
}

function buildFallbackAnalysis(
  candidate: Candidate,
  job: JobDescription,
  warning?: string
): AiAnalysisResult {
  const semantic = evaluateSkillsSemantically(job.requiredSkills, candidate);
  const rationale = `${candidate.fullName} brings ${candidate.yearsExperience} years of experience${
    semantic.matchedSkills.length > 0
      ? ` with semantic & technical alignment on ${semantic.matchedSkills.slice(0, 5).join(', ')}`
      : ''
  }.${semantic.missingSkills.length > 0 ? ` Gaps to probe: ${semantic.missingSkills.slice(0, 3).join(', ')}.` : ' Covers all listed core requirements.'}`;

  const questions = [
    `Walk through how you designed and shipped a project using ${semantic.matchedSkills[0] || candidate.skills[0] || 'your primary stack'}.`,
    semantic.missingSkills[0]
      ? `What is your hands-on experience with ${semantic.missingSkills[0]}, and how would you ramp up on it for ${job.title}?`
      : `How do you measure and maintain reliability and performance across production deployments?`
  ];

  return {
    rationale,
    questions,
    matchedSkills: semantic.matchedSkills,
    missingSkills: semantic.missingSkills,
    skillMatchDetails: semantic.details,
    source: 'fallback',
    warning
  };
}

async function callOpenRouterDirect(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://localhost',
      'X-Title': 'TalentFit AI Resume Scoring'
    },
    body: JSON.stringify({
      model: model || DEFAULT_OPENROUTER_MODEL,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenRouter HTTP ${response.status}: ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const content: string | undefined = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('OpenRouter returned an empty response');
  }
  return content;
}

/**
 * Performs deep semantic skill & resume evaluation via OpenRouter (or Edge Function),
 * understanding skill meaning & equivalences rather than literal keyword matching.
 */
export async function analyzeResumeWithOpenRouter(
  candidate: Candidate,
  job: JobDescription,
  settings: ApiSettings
): Promise<AiAnalysisResult> {
  const apiKey = settings.openRouterApiKey.trim();

  if (settings.useLiveApi && apiKey) {
    try {
      const content = await callOpenRouterDirect(
        apiKey,
        settings.openRouterModel || DEFAULT_OPENROUTER_MODEL,
        `You are a senior technical recruiter performing SEMANTIC candidate evaluation.
Understand the MEANING behind skills rather than naive keyword matching (for example: Tailwind CSS / SCSS / Bootstrap demonstrate CSS3 & Responsive Web Design; TypeScript demonstrates JavaScript (ES6+); Axios/Fetch/Express demonstrate REST API integration; GitHub/Git demonstrate Git and GitHub; React/JSX demonstrate HTML5).
Check BOTH listed skills AND every Project + Technologies Used in Projects + Work History. A technology applied in a real project counts as strong practical evidence even if omitted from the top Skills summary.
Evaluate EVERY required skill against the candidate's listed skills, projects, technologies used, and work history.
Respond ONLY with valid JSON matching:
{
  "rationale": "2-3 sentence grounded evaluation citing actual resume projects, project technologies, and experience",
  "questions": ["3 specific technical interview questions tailored to this candidate's projects and stack"],
  "skillEvaluations": [
    {
      "requiredSkill": "exact string from requiredSkills",
      "matched": true | false,
      "matchType": "exact" | "semantic" | "transferable" | "missing",
      "evidence": "short concrete evidence citing the project/tech or work experience, or why missing"
    }
  ]
}`,
        `Candidate: ${candidate.fullName}
Experience: ${candidate.yearsExperience} years
Listed Skills: ${candidate.skills.join(', ')}
Work History & Projects: ${candidate.workHistory
          .map((w) => {
            const techLabel =
              Array.isArray(w.technologies) && w.technologies.length > 0
                ? ` [Technologies: ${w.technologies.join(', ')}]`
                : '';
            return `${w.role} (${w.company}, ${w.duration})${techLabel}: ${w.highlights.join('; ')}`;
          })
          .join(' | ')}
Education: ${candidate.education.map((e) => `${e.degree} at ${e.institution} (${e.year})`).join(' | ')}
Full Resume Text:
${(candidate.rawText || '').slice(0, 4500)}

Target Job Title: ${job.title}
Min Experience: ${job.minExperienceYears} years
Required Skills (evaluate EVERY one): ${JSON.stringify(job.requiredSkills)}
Job Description: ${job.description.slice(0, 1500)}`
      );

      const parsed = extractJsonObject<{
        rationale?: unknown;
        questions?: unknown;
        skillEvaluations?: unknown;
      }>(content);

      if (parsed && typeof parsed.rationale === 'string') {
        const cleanQuestions = Array.isArray(parsed.questions)
          ? parsed.questions.filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          : buildFallbackAnalysis(candidate, job).questions;

        let matchedSkills: string[] | undefined;
        let missingSkills: string[] | undefined;
        let skillMatchDetails: SkillMatchDetail[] | undefined;

        if (Array.isArray(parsed.skillEvaluations) && parsed.skillEvaluations.length > 0) {
          const evalMap = new Map<string, SkillMatchDetail>();
          for (const item of parsed.skillEvaluations) {
            if (item && typeof item === 'object') {
              const rec = item as Record<string, unknown>;
              const req = typeof rec.requiredSkill === 'string' ? rec.requiredSkill : '';
              if (req) {
                evalMap.set(req.toLowerCase(), {
                  requiredSkill: req,
                  matched: Boolean(rec.matched),
                  matchType:
                    rec.matchType === 'exact' ||
                    rec.matchType === 'semantic' ||
                    rec.matchType === 'transferable' ||
                    rec.matchType === 'missing'
                      ? rec.matchType
                      : rec.matched
                      ? 'semantic'
                      : 'missing',
                  evidence: typeof rec.evidence === 'string' ? rec.evidence : ''
                });
              }
            }
          }

          const fallbackSemantic = evaluateSkillsSemantically(job.requiredSkills, candidate);
          skillMatchDetails = job.requiredSkills.map((reqSkill, idx) => {
            const found = evalMap.get(reqSkill.toLowerCase());
            return found ? { ...found, requiredSkill: reqSkill } : fallbackSemantic.details[idx];
          });
          matchedSkills = skillMatchDetails.filter((d) => d.matched).map((d) => d.requiredSkill);
          missingSkills = skillMatchDetails.filter((d) => !d.matched).map((d) => d.requiredSkill);
        }

        return {
          rationale: parsed.rationale,
          questions: cleanQuestions,
          matchedSkills,
          missingSkills,
          skillMatchDetails,
          source: 'openrouter'
        };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OpenRouter request failed';
      return buildFallbackAnalysis(candidate, job, msg);
    }
  }

  // Try Supabase Edge Function if direct OpenRouter isn't enabled
  try {
    const { data, error } = await supabase.functions.invoke('ai-analyze', {
      body: {
        candidate: {
          fullName: candidate.fullName,
          skills: candidate.skills,
          yearsExperience: candidate.yearsExperience,
          rawText: candidate.rawText
        },
        job: {
          title: job.title,
          requiredSkills: job.requiredSkills,
          minExperienceYears: job.minExperienceYears,
          description: job.description
        },
        apiKey,
        model: settings.openRouterModel || DEFAULT_OPENROUTER_MODEL
      }
    });

    if (!error && data && typeof data.rationale === 'string' && Array.isArray(data.questions)) {
      return {
        rationale: data.rationale,
        questions: data.questions,
        source: data.source === 'openrouter' ? 'openrouter' : 'fallback',
        warning: data.warning
      };
    }
  } catch {
    // Ignore and return local semantic fallback
  }

  return buildFallbackAnalysis(candidate, job);
}

export interface ParsedResumeFields {
  fullName: string;
  email: string;
  phone: string;
  linkedInUrl?: string;
  githubUrl?: string;
  yearsExperience: number;
  skills: string[];
  education: EducationItem[];
  workHistory: WorkExperienceItem[];
}

function isStandaloneHeading(line: string, pattern: RegExp): boolean {
  const clean = line.replace(/[:\-_=•*\s]+$/g, '').replace(/^[-•*\s]+/, '').trim();
  return clean.length > 0 && clean.length <= 45 && pattern.test(clean);
}

const SECTION_HEADING_END_RE =
  /^(?:EDUCATION|ACADEMIC\s+QUALIFICATIONS?|QUALIFICATIONS?|CERTIFICATIONS?|COURSES?|ACHIEVEMENTS?|AWARDS?|HONORS?|PUBLICATIONS?|EXTRACURRICULAR|ACTIVITIES|VOLUNTEER|LEADERSHIP|DECLARATION|LANGUAGES?|HOBBIES|INTERESTS|REFERENCES|SUMMARY|CAREER\s+OBJECTIVE|OBJECTIVE|PROFILE|WORK\s+EXPERIENCE|EXPERIENCE|EMPLOYMENT|INTERNSHIPS?|TECHNICAL\s+SKILLS|CORE\s+SKILLS|KEY\s+SKILLS|SKILLS|TECH\s+STACK|PROGRAMMING\s+LANGUAGES)$/i;

const PROJECT_SECTION_START_RE =
  /^(?:ACADEMIC\s+PROJECTS?|PERSONAL\s+PROJECTS?|TECHNICAL\s+PROJECTS?|KEY\s+PROJECTS?|MAJOR\s+PROJECTS?|MINI\s+PROJECTS?|RELEVANT\s+PROJECTS?|SELECTED\s+PROJECTS?|SOFTWARE\s+PROJECTS?|WEB(?:\s+DEVELOPMENT)?\s+PROJECTS?|FRONTEND\s+PROJECTS?|FULL[-\s]*STACK\s+PROJECTS?|PROJECTS?\s+(?:DEVELOPED|BUILT|UNDERTAKEN|SUMMARY)|PROJECT\s+WORK|PROJECT\s+EXPERIENCE|CAPSTONE\s+PROJECTS?|PROJECTS?\s*(?:&|AND)\s*INTERNSHIPS?|PROJECTS?)$/i;

const SKILLS_SECTION_START_RE =
  /^(?:TECHNICAL\s+SKILLS|CORE\s+SKILLS|KEY\s+SKILLS|SKILLS\s*(?:&|AND)\s*TOOLS|TOOLS\s*(?:&|AND)\s*TECHNOLOGIES|PROGRAMMING\s+LANGUAGES|TECH\s+STACK|CORE\s+COMPETENCIES|COMPETENCIES|TECHNOLOGIES|SKILLS)$/i;

const WORK_SECTION_START_RE =
  /^(?:WORK\s+EXPERIENCE|PROFESSIONAL\s+EXPERIENCE|EXPERIENCE|EMPLOYMENT\s+HISTORY|EMPLOYMENT|INTERNSHIPS?|INTERNSHIP\s+EXPERIENCE)$/i;

function extractSectionLines(rawText: string, startRegex: RegExp): string[] {
  const lines = normalizeResumeText(rawText)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let inSection = false;
  const collected: string[] = [];

  for (const rawLine of lines) {
    // Handle inline headings like "PROJECTS: AI Resume Analyzer | React"
    const colonIdx = rawLine.indexOf(':');
    if (!inSection && colonIdx > 2 && colonIdx < 40) {
      const prefix = rawLine.slice(0, colonIdx).trim();
      const rest = rawLine.slice(colonIdx + 1).trim();
      if (isStandaloneHeading(prefix, startRegex)) {
        inSection = true;
        if (rest) collected.push(rest);
        continue;
      }
    }

    if (!inSection) {
      if (isStandaloneHeading(rawLine, startRegex)) {
        inSection = true;
      }
      continue;
    }

    if (isStandaloneHeading(rawLine, SECTION_HEADING_END_RE) && !isStandaloneHeading(rawLine, startRegex)) {
      break;
    }
    collected.push(rawLine);
  }

  return collected;
}

function estimateYearsFromResume(rawText: string): number {
  const normalized = normalizeResumeText(rawText);
  const expMatch = normalized.match(
    /\b(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+|industry\s+|work\s+|relevant\s+|software\s+|frontend\s+|backend\s+|full[-\s]?stack\s+)?(?:experience|exp)\b/i
  );
  if (expMatch) {
    return Math.min(35, parseFloat(expMatch[1]));
  }

  // Only inspect explicit Work Experience / Internship / Employment sections (never Education or Objective dates)
  const workLines = extractSectionLines(normalized, WORK_SECTION_START_RE).join(' ');
  if (!workLines.trim()) {
    return 0;
  }

  const monthMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
  };
  const monthRangeMatches = Array.from(
    workLines.matchAll(
      /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(20\d{2})\s*[-–to]+\s*(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(20\d{2})|(present|current))/gi
    )
  );
  if (monthRangeMatches.length > 0) {
    let totalMonths = 0;
    const now = new Date();
    for (const m of monthRangeMatches) {
      const startM = monthMap[m[1].toLowerCase().slice(0, 3)] ?? 0;
      const startY = parseInt(m[2], 10);
      const endM = m[5] ? now.getMonth() : monthMap[(m[3] || 'dec').toLowerCase().slice(0, 3)] ?? 6;
      const endY = m[5] ? now.getFullYear() : parseInt(m[4], 10);
      const diff = (endY - startY) * 12 + (endM - startM) + 1;
      if (diff > 0 && diff <= 180) totalMonths += diff;
    }
    if (totalMonths > 0) return Math.min(30, parseFloat((totalMonths / 12).toFixed(1)));
  }

  const yearRanges = Array.from(workLines.matchAll(/(20\d{2})\s*[-to]+\s*(20\d{2}|present|current)/gi));
  if (yearRanges.length > 0) {
    let totalYears = 0;
    const currentYear = new Date().getFullYear();
    for (const m of yearRanges) {
      const start = parseInt(m[1], 10);
      const end = /present|current/i.test(m[2]) ? currentYear : parseInt(m[2], 10);
      if (end >= start && end - start <= 15) {
        totalYears += Math.max(0.5, end - start);
      }
    }
    if (totalYears > 0) return Math.min(30, parseFloat(totalYears.toFixed(1)));
  }

  return 0;
}

function extractProjectsFromRawText(rawText: string): WorkExperienceItem[] {
  const blockLines = extractSectionLines(rawText, PROJECT_SECTION_START_RE);
  if (blockLines.length === 0) return [];

  const projects: WorkExperienceItem[] = [];
  let currentTitle = '';
  let currentBullets: string[] = [];
  let currentTechs = new Set<string>();

  const flushProject = () => {
    if (!currentTitle && currentBullets.length === 0) return;
    const combinedText = `${currentTitle} ${currentBullets.join(' ')}`.toLowerCase();
    for (const known of KNOWN_SKILLS) {
      if (termAppearsInText(combinedText, known)) {
        currentTechs.add(known);
      }
    }
    const techList = Array.from(currentTechs);
    projects.push({
      company: 'Project',
      role: currentTitle || 'Technical Project',
      duration: 'Project Build',
      entryType: 'project',
      technologies: techList,
      highlights:
        currentBullets.length > 0
          ? currentBullets.slice(0, 6)
          : [`Implemented ${currentTitle}${techList.length > 0 ? ` using ${techList.join(', ')}` : ''}.`]
    });
    currentTitle = '';
    currentBullets = [];
    currentTechs = new Set<string>();
  };

  for (const line of blockLines) {
    const techLineMatch = line.match(
      /^(?:[-•*]\s*)?(?:tech\s*stack|technologies(?:\s+used)?|tools(?:\s+used)?|built\s+with|skills\s+used|environment|stack)\s*:\s*(.+)$/i
    );
    if (techLineMatch?.[1]) {
      techLineMatch[1]
        .split(/[,|/;]+/)
        .map((t) => t.replace(/[.;]+$/, '').trim())
        .filter((t) => t.length >= 2 && t.length <= 40)
        .forEach((t) => currentTechs.add(t));
      continue;
    }

    const isBullet = /^[-•*]\s+/.test(line);
    const numberedTitleMatch = line.match(/^\d+[.)]\s+(.+)$/);
    const cleanCandidate = (numberedTitleMatch ? numberedTitleMatch[1] : line).replace(/^[-•*]\s+/, '').trim();
    const hasDelimiterTitle = /\s*(?:\||—|--|\s-\s)\s*/.test(cleanCandidate) && cleanCandidate.length <= 110;
    const looksLikeProjectHeader =
      Boolean(numberedTitleMatch) ||
      hasDelimiterTitle ||
      (!isBullet &&
        cleanCandidate.length >= 3 &&
        cleanCandidate.length <= 95 &&
        !/[.!?]$/.test(cleanCandidate) &&
        !/^(?:built|developed|implemented|created|designed|integrated|deployed|used|worked|managed|led)\b/i.test(
          cleanCandidate
        ));

    if (looksLikeProjectHeader && (currentTitle || currentBullets.length > 0)) {
      flushProject();
    }

    if (!currentTitle && looksLikeProjectHeader) {
      const parts = cleanCandidate.split(/\s*(?:\||—|--|\s-\s)\s*/);
      currentTitle = parts[0].replace(/\s*\([^)]*(?:20\d{2}|present)[^)]*\)\s*$/i, '').trim();
      const parenTech = currentTitle.match(/\(([^)]+)\)$/);
      if (parenTech?.[1] && parenTech[1].includes(',')) {
        parenTech[1]
          .split(/[,/]+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 2 && t.length <= 32)
          .forEach((t) => currentTechs.add(t));
        currentTitle = currentTitle.replace(/\([^)]+\)$/, '').trim();
      }
      if (parts[1]) {
        parts[1]
          .split(/[,/]+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 2 && t.length <= 32 && !/^20\d{2}|github|live|demo$/i.test(t))
          .forEach((t) => currentTechs.add(t));
      }
    } else {
      currentBullets.push(line.replace(/^[-•*]\s*/, ''));
    }
  }
  flushProject();

  return projects.slice(0, 8);
}

/**
 * Deterministic local resume extractor that ONLY extracts facts present in rawText (never invents fake jobs/phones).
 */
export function parseResumeTextLocally(rawText: string, overrideName?: string): ParsedResumeFields {
  const cleanRawText = normalizeResumeText(rawText);
  const lines = cleanRawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = cleanRawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = cleanRawText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3,5}\)|\d{3,5})[\s.-]?\d{3,5}[\s.-]?\d{3,5}/);
  const linkedinMatch = cleanRawText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = cleanRawText.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  const lower = cleanRawText.toLowerCase();
  const matchedKnown = KNOWN_SKILLS.filter((skill) => termAppearsInText(lower, skill));
  const extractedProjects = extractProjectsFromRawText(cleanRawText);
  const projectTechs = extractedProjects.flatMap((p) => p.technologies || []);

  // Capture comma/pipe/bullet items explicitly listed under any Skills section
  const skillsLines = extractSectionLines(cleanRawText, SKILLS_SECTION_START_RE);
  const sectionSkills: string[] = [];
  if (skillsLines.length > 0) {
    const rawItems = skillsLines
      .join(', ')
      .replace(
        /\b(?:programming\s+languages|web\s+technologies|frameworks\s*(?:&|and)?\s*libraries|tools\s*(?:&|and)?\s*platforms|version\s+control|ui\/styling|languages|frontend|backend|frameworks|databases|libraries|tools|cloud|other|apis)\s*:\s*/gi,
        ', '
      )
      .split(/[,|\n•·;/]+/)
      .map((s) => s.replace(/^[-*\s]+/, '').replace(/[.;]+$/, '').trim())
      .filter((s) => s.length >= 2 && s.length <= 36 && !/\d{4}/.test(s));
    sectionSkills.push(...rawItems);
  }

  const seenSkillKeys = new Set<string>();
  const extractedSkills: string[] = [];
  for (const s of [...matchedKnown, ...sectionSkills, ...projectTechs]) {
    const key = s.toLowerCase();
    if (!seenSkillKeys.has(key)) {
      seenSkillKeys.add(key);
      extractedSkills.push(s);
    }
  }

  const firstLineName = lines.find(
    (l) =>
      l.length >= 2 &&
      l.length <= 50 &&
      !l.includes('@') &&
      !l.includes('http') &&
      !/^(resume|curriculum vitae|summary|objective|education|skills|experience|projects)/i.test(l)
  );

  const fullName = (overrideName?.trim() || firstLineName || 'Candidate').split('|')[0].trim();
  const yearsExperience = estimateYearsFromResume(cleanRawText);

  // Extract education line if present
  const eduLines = lines.filter((l) =>
    /(B\.?S\.?|M\.?S\.?|B\.?Tech|M\.?Tech|B\.?E\.?|MCA|BCA|B\.?Sc|M\.?Sc|Bachelor|Master|Diploma|University|Institute|College)/i.test(l)
  );
  const education: EducationItem[] =
    eduLines.length > 0
      ? [
          {
            institution: eduLines[0].slice(0, 80),
            degree: eduLines[1]?.slice(0, 80) || eduLines[0].slice(0, 80),
            year: (eduLines.join(' ').match(/20\d{2}|19\d{2}/)?.[0]) || '—'
          }
        ]
      : [];

  // Extract formal work/internship bullets if present, and combine with extracted projects
  const workLines = extractSectionLines(cleanRawText, WORK_SECTION_START_RE);
  const workEntries: WorkExperienceItem[] = [];
  if (workLines.length > 0) {
    const workTechs = KNOWN_SKILLS.filter((k) => termAppearsInText(workLines.join(' ').toLowerCase(), k));
    workEntries.push({
      company: 'From Resume Experience',
      role:
        workLines.find((l) => /(engineer|developer|intern|analyst|designer|architect|trainee)/i.test(l)) ||
        'Experience',
      duration: yearsExperience > 0 ? `${yearsExperience} yrs` : 'Listed in resume',
      entryType: 'work',
      technologies: workTechs,
      highlights: workLines.map((b) => b.replace(/^[-•*]\s*/, '')).slice(0, 6)
    });
  }

  const bulletLines = lines
    .filter((l) => l.startsWith('-') || l.startsWith('•') || l.length > 40)
    .slice(0, 5);

  const combinedHistory = [...workEntries, ...extractedProjects];
  const workHistory: WorkExperienceItem[] =
    combinedHistory.length > 0
      ? combinedHistory
      : bulletLines.length > 0
      ? [
          {
            company: 'From Uploaded Resume',
            role: lines.find((l) => /(engineer|developer|intern|analyst|designer|architect)/i.test(l)) || 'Applicant Profile',
            duration: yearsExperience > 0 ? `${yearsExperience} yrs` : 'Listed in resume',
            entryType: 'work',
            technologies: extractedSkills.slice(0, 8),
            highlights: bulletLines.map((b) => b.replace(/^[-•*]\s*/, ''))
          }
        ]
      : [];

  return {
    fullName,
    email: emailMatch?.[0] || '',
    phone: phoneMatch?.[0]?.trim() || '',
    linkedInUrl: linkedinMatch?.[0],
    githubUrl: githubMatch?.[0],
    yearsExperience,
    skills: extractedSkills,
    education,
    workHistory
  };
}

/**
 * Extracts structured candidate details directly from real resume text using OpenRouter LLM,
 * falling back to deterministic extraction (never inventing fake companies or contacts).
 */
export async function parseResumeTextWithOpenRouter(
  rawText: string,
  overrideName: string | undefined,
  settings: ApiSettings
): Promise<ParsedResumeFields> {
  const local = parseResumeTextLocally(rawText, overrideName);
  const apiKey = settings.openRouterApiKey.trim();

  if (!settings.useLiveApi || !apiKey) {
    return local;
  }

  try {
    const content = await callOpenRouterDirect(
      apiKey,
      settings.openRouterModel || DEFAULT_OPENROUTER_MODEL,
      `You are an accurate resume parser. Extract ONLY facts explicitly stated in the resume text. NEVER invent fake phone numbers, fake emails, fake companies, or fake years of experience.
If a field is missing, use empty string "" or 0 or [].
Count total professional/internship experience in years accurately (e.g. 0 for students with only academic projects, 0.5 for a 6-month internship). NEVER count Education/degree dates (e.g. B.Tech 2022-2026) or personal/academic Projects toward yearsExperience. If there are only Projects and Education with no jobs or internships, yearsExperience MUST be 0.
IMPORTANT: Include BOTH formal employment/internships AND personal/academic Projects in "workHistory".
For projects, set "company": "Project", "role": "<Project Title>", "duration": "Project Build", "entryType": "project", and "technologies": [<technologies used in that project>].
Include all technologies used across skills and projects inside the top-level "skills" array too.
Respond ONLY with valid JSON:
{
  "fullName": string,
  "email": string,
  "phone": string,
  "linkedInUrl": string,
  "githubUrl": string,
  "yearsExperience": number,
  "skills": string[],
  "education": [{"institution": string, "degree": string, "year": string}],
  "workHistory": [{"company": string, "role": string, "duration": string, "entryType": "work" | "project", "technologies": string[], "highlights": string[]}]
}`,
      `Candidate Name Override: ${overrideName?.trim() || 'None (extract from resume)'}\n\nResume Text:\n${rawText.slice(0, 8000)}`
    );

    const parsed = extractJsonObject<Partial<ParsedResumeFields>>(content);
    if (!parsed) return local;

    const llmWorkHistory: WorkExperienceItem[] = Array.isArray(parsed.workHistory)
      ? parsed.workHistory.map((item) => ({
          company: item.company || 'From Uploaded Resume',
          role: item.role || 'Role / Project',
          duration: item.duration || 'Listed in resume',
          entryType: item.entryType === 'project' || /project/i.test(item.company || '') ? 'project' : 'work',
          technologies: Array.isArray(item.technologies)
            ? item.technologies.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            : [],
          highlights: Array.isArray(item.highlights)
            ? item.highlights.filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
            : []
        }))
      : local.workHistory;

    const hasProjectInLlm = llmWorkHistory.some((w) => w.entryType === 'project');
    const localProjects = local.workHistory.filter((w) => w.entryType === 'project');
    const mergedWorkHistory =
      !hasProjectInLlm && localProjects.length > 0
        ? [...llmWorkHistory, ...localProjects]
        : llmWorkHistory.length > 0
        ? llmWorkHistory
        : local.workHistory;

    const rawSkillCandidates = [
      ...(Array.isArray(parsed.skills)
        ? parsed.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : []),
      ...local.skills,
      ...mergedWorkHistory.flatMap((w) => w.technologies || [])
    ];
    const dedupMap = new Map<string, string>();
    rawSkillCandidates.forEach((s) => {
      const k = s.trim().toLowerCase();
      if (k && !dedupMap.has(k)) dedupMap.set(k, s.trim());
    });

    const hasFormalWorkEntry = mergedWorkHistory.some(
      (w) => w.entryType === 'work' && w.company !== 'From Uploaded Resume'
    );
    const parsedYears =
      typeof parsed.yearsExperience === 'number' && !Number.isNaN(parsed.yearsExperience)
        ? Math.max(0, parsed.yearsExperience)
        : local.yearsExperience;
    const safeYearsExperience =
      !hasFormalWorkEntry && local.yearsExperience === 0 ? 0 : parsedYears;

    return {
      fullName:
        overrideName?.trim() ||
        (typeof parsed.fullName === 'string' && parsed.fullName.trim()) ||
        local.fullName,
      email: typeof parsed.email === 'string' ? parsed.email.trim() : local.email,
      phone: typeof parsed.phone === 'string' ? parsed.phone.trim() : local.phone,
      linkedInUrl:
        (typeof parsed.linkedInUrl === 'string' && parsed.linkedInUrl.trim()) || local.linkedInUrl,
      githubUrl:
        (typeof parsed.githubUrl === 'string' && parsed.githubUrl.trim()) || local.githubUrl,
      yearsExperience: safeYearsExperience,
      skills: Array.from(dedupMap.values()),
      education: Array.isArray(parsed.education) && parsed.education.length > 0 ? parsed.education : local.education,
      workHistory: mergedWorkHistory
    };
  } catch {
    return local;
  }
}

/**
 * Non-destructively enriches a loaded candidate from its stored rawText so previously
 * uploaded resumes (e.g. from mobile or older parser versions) gain structured projects,
 * project technologies, and complete skill/education extraction.
 */
export function enrichCandidateFromRawText(candidate: Candidate): Candidate {
  if (!candidate.rawText || candidate.rawText.trim().length < 25) {
    return candidate;
  }

  const local = parseResumeTextLocally(candidate.rawText, candidate.fullName);
  const existingWork = Array.isArray(candidate.workHistory) ? candidate.workHistory : [];
  const normalizedExisting = existingWork.map((w) => {
    const inferredTechs =
      Array.isArray(w.technologies) && w.technologies.length > 0
        ? w.technologies
        : KNOWN_SKILLS.filter((k) =>
            termAppearsInText(`${w.role} ${(w.highlights || []).join(' ')}`.toLowerCase(), k)
          );
    const asProject = isProjectWorkItem(w, candidate.yearsExperience);
    return {
      ...w,
      entryType: (asProject ? 'project' : w.entryType || 'work') as 'work' | 'project',
      technologies: inferredTechs
    };
  });

  const localProjects = local.workHistory.filter((w) => w.entryType === 'project');
  const existingProjectRoles = new Set(
    normalizedExisting
      .filter((w) => w.entryType === 'project')
      .map((w) => w.role.toLowerCase().trim())
  );

  const missingLocalProjects = localProjects.filter(
    (p) => !existingProjectRoles.has(p.role.toLowerCase().trim())
  );

  const mergedWork =
    missingLocalProjects.length > 0
      ? [
          ...normalizedExisting.filter((w) => w.company !== 'From Uploaded Resume'),
          ...missingLocalProjects
        ]
      : normalizedExisting.length > 0
      ? normalizedExisting
      : local.workHistory;

  const skillMap = new Map<string, string>();
  for (const s of [...(candidate.skills || []), ...local.skills, ...mergedWork.flatMap((w) => w.technologies || [])]) {
    const clean = typeof s === 'string' ? s.trim() : '';
    const key = clean.toLowerCase();
    if (clean && !skillMap.has(key)) {
      skillMap.set(key, clean);
    }
  }

  const hasFormalWork =
    extractSectionLines(candidate.rawText, WORK_SECTION_START_RE).length > 0 ||
    mergedWork.some(
      (w) => w.entryType === 'work' && w.company !== 'From Uploaded Resume' && w.company !== 'From Resume Experience'
    );
  const safeYears =
    !hasFormalWork && local.yearsExperience === 0
      ? 0
      : candidate.yearsExperience > 0
      ? candidate.yearsExperience
      : local.yearsExperience;

  return {
    ...candidate,
    email: candidate.email || local.email,
    phone: candidate.phone || local.phone,
    yearsExperience: safeYears,
    skills: Array.from(skillMap.values()),
    education:
      Array.isArray(candidate.education) && candidate.education.length > 0
        ? candidate.education
        : local.education,
    workHistory: mergedWork
  };
}
