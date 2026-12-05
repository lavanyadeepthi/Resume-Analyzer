import {
  ApiSettings,
  Candidate,
  EducationItem,
  JobDescription,
  SkillMatchDetail,
  WorkExperienceItem
} from '../types';
import { supabase } from './supabaseClient';
import { evaluateSkillsSemantically, generateTextEmbedding, termAppearsInText } from './vectorEngine';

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
  'React', 'React.js', 'TypeScript', 'JavaScript', 'ES6', 'ES6+', 'HTML5', 'HTML', 'CSS3', 'CSS',
  'SCSS', 'Sass', 'Tailwind CSS', 'Bootstrap', 'Material UI', 'MUI', 'Chakra UI', 'Shadcn',
  'Next.js', 'Redux', 'Zustand', 'Vue', 'Angular', 'Svelte', 'Node.js', 'Express', 'Express.js', 'NestJS',
  'Python', 'FastAPI', 'Django', 'Flask', 'PostgreSQL', 'SQL', 'MySQL', 'SQLite', 'Prisma', 'Supabase',
  'MongoDB', 'Redis', 'Firebase', 'GraphQL', 'REST API', 'Axios', 'Postman', 'Swagger', 'WebSockets',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Vercel', 'Linux', 'Git', 'GitHub', 'GitLab', 'CI/CD',
  'GitHub Actions', 'OpenRouter', 'OpenAI API', 'LangChain', 'PyTorch', 'Vector Search', 'Pinecone',
  'pgvector', 'RAG', 'Jest', 'Vitest', 'Cypress', 'Playwright', 'Figma', 'Responsive Web Design',
  'Responsive Design', 'State Management', 'Web Vitals', 'Java', 'C++', 'Data Structures', 'Algorithms'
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

function estimateYearsFromResume(rawText: string): number {
  const expMatch = rawText.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp)?/i);
  if (expMatch) {
    return Math.min(35, parseFloat(expMatch[1]));
  }

  // Look for work/internship year ranges (e.g. "2023 - 2025", "2024 - Present") excluding education sections if possible
  const expSectionMatch = rawText.match(/(?:EXPERIENCE|INTERNSHIP|EMPLOYMENT)[\s\S]{0,1200}/i);
  const target = expSectionMatch ? expSectionMatch[0] : '';
  const yearRanges = Array.from(target.matchAll(/(20\d{2})\s*[-–to]+\s*(20\d{2}|present|current)/gi));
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
  const projMatch = rawText.match(
    /(?:^|\n)\s*(?:ACADEMIC\s+PROJECTS|PERSONAL\s+PROJECTS|KEY\s+PROJECTS|PROJECTS)\s*:?\s*\n([\s\S]{1,3500}?)(?=\n\s*(?:EDUCATION|CERTIFICATIONS|ACHIEVEMENTS|AWARDS|PUBLICATIONS|EXTRACURRICULAR|DECLARATION|LANGUAGES|HOBBIES|INTERESTS|REFERENCES)\b|$)/i
  );
  if (!projMatch?.[1]) return [];

  const blockLines = projMatch[1]
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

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
          ? currentBullets.slice(0, 5)
          : [`Implemented ${currentTitle}${techList.length > 0 ? ` using ${techList.join(', ')}` : ''}.`]
    });
    currentTitle = '';
    currentBullets = [];
    currentTechs = new Set<string>();
  };

  for (const line of blockLines) {
    const techLineMatch = line.match(
      /^(?:[-•*]\s*)?(?:tech\s*stack|technologies(?:\s+used)?|tools(?:\s+used)?|built\s+with|stack)\s*:\s*(.+)$/i
    );
    if (techLineMatch?.[1]) {
      techLineMatch[1]
        .split(/[,|/;]+/)
        .map((t) => t.replace(/[.;]+$/, '').trim())
        .filter((t) => t.length >= 2 && t.length <= 36)
        .forEach((t) => currentTechs.add(t));
      continue;
    }

    const isBullet = /^[-•*]\s+/.test(line);
    const looksLikeProjectHeader =
      !isBullet &&
      line.length >= 3 &&
      line.length <= 95 &&
      !/[.!?]$/.test(line);

    if (looksLikeProjectHeader && (currentTitle || currentBullets.length > 0)) {
      flushProject();
    }

    if (!currentTitle && looksLikeProjectHeader) {
      const pipeSplit = line.split(/\s*\|\s*/);
      currentTitle = pipeSplit[0].trim();
      if (pipeSplit[1]) {
        pipeSplit[1]
          .split(/[,/]+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 2 && t.length <= 30)
          .forEach((t) => currentTechs.add(t));
      }
    } else {
      currentBullets.push(line.replace(/^[-•*]\s*/, ''));
    }
  }
  flushProject();

  return projects.slice(0, 6);
}

/**
 * Deterministic local resume extractor that ONLY extracts facts present in rawText (never invents fake jobs/phones).
 */
export function parseResumeTextLocally(rawText: string, overrideName?: string): ParsedResumeFields {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3,5}\)|\d{3,5})[\s.-]?\d{3,5}[\s.-]?\d{3,5}/);
  const linkedinMatch = rawText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = rawText.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  const lower = rawText.toLowerCase();
  const matchedKnown = KNOWN_SKILLS.filter((skill) => termAppearsInText(lower, skill));
  const extractedProjects = extractProjectsFromRawText(rawText);
  const projectTechs = extractedProjects.flatMap((p) => p.technologies || []);

  // Also capture comma/pipe-separated items explicitly listed under a Skills section
  const skillsSectionMatch = rawText.match(
    /(?:^|\n)\s*(?:TECHNICAL\s+SKILLS|CORE\s+SKILLS|SKILLS|TECHNOLOGIES|TECH\s+STACK|COMPETENCIES)\s*:?\s*\n?([\s\S]{1,600}?)(?=\n\s*(?:EXPERIENCE|WORK\s+EXPERIENCE|EMPLOYMENT|PROJECTS|ACADEMIC\s+PROJECTS|PERSONAL\s+PROJECTS|EDUCATION|INTERNSHIP|CERTIFICATIONS|ACHIEVEMENTS|SUMMARY)\b|$)/i
  );
  const sectionSkills: string[] = [];
  if (skillsSectionMatch?.[1]) {
    const rawItems = skillsSectionMatch[1]
      .replace(/\b(?:languages|frontend|backend|frameworks|databases|tools|cloud|libraries|other)\s*:\s*/gi, ', ')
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
  const yearsExperience = estimateYearsFromResume(rawText);

  // Extract education line if present
  const eduLines = lines.filter((l) =>
    /(B\.?S\.?|M\.?S\.?|B\.?Tech|M\.?Tech|B\.?E\.?|MCA|BCA|Bachelor|Master|University|Institute|College)/i.test(l)
  );
  const education: EducationItem[] =
    eduLines.length > 0
      ? [
          {
            institution: eduLines[0].slice(0, 80),
            degree: eduLines[1]?.slice(0, 80) || 'Degree listed in resume',
            year: (eduLines.join(' ').match(/20\d{2}|19\d{2}/)?.[0]) || '—'
          }
        ]
      : [];

  // Prefer structured projects if found; add general bullets only if no projects or formal experience found
  const bulletLines = lines
    .filter((l) => l.startsWith('-') || l.startsWith('•') || l.length > 40)
    .slice(0, 4);

  const workHistory: WorkExperienceItem[] =
    extractedProjects.length > 0
      ? extractedProjects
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
Count total professional/internship experience in years accurately (e.g. 0 for students with only academic projects, 0.5 for a 6-month internship).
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
        : local.skills),
      ...mergedWorkHistory.flatMap((w) => w.technologies || [])
    ];
    const dedupMap = new Map<string, string>();
    rawSkillCandidates.forEach((s) => {
      const k = s.trim().toLowerCase();
      if (k && !dedupMap.has(k)) dedupMap.set(k, s.trim());
    });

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
      yearsExperience:
        typeof parsed.yearsExperience === 'number' && !Number.isNaN(parsed.yearsExperience)
          ? Math.max(0, parsed.yearsExperience)
          : local.yearsExperience,
      skills: Array.from(dedupMap.values()),
      education: Array.isArray(parsed.education) ? parsed.education : local.education,
      workHistory: mergedWorkHistory
    };
  } catch {
    return local;
  }
}
