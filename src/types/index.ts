export interface EducationItem {
  institution: string;
  degree: string;
  year: string;
}

export interface WorkExperienceItem {
  company: string;
  role: string;
  duration: string;
  highlights: string[];
  technologies?: string[];
  entryType?: 'work' | 'project';
}

export interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  linkedInUrl?: string;
  githubUrl?: string;
  gdriveLink?: string;
  fileName: string;
  rawText: string;
  yearsExperience: number;
  skills: string[];
  education: EducationItem[];
  workHistory: WorkExperienceItem[];
  embedding?: number[];
  createdAt: string;
}

export interface JobDescription {
  id: string;
  title: string;
  department: string;
  location: string;
  minExperienceYears: number;
  requiredSkills: string[];
  preferredSkills: string[];
  description: string;
  weights: {
    technicalSkills: number;
    experience: number;
    softSkills: number;
    education: number;
  };
  embedding?: number[];
}

export interface ScoreBreakdown {
  technical: number;
  experience: number;
  softSkills: number;
  education: number;
}

export interface SkillMatchDetail {
  requiredSkill: string;
  matched: boolean;
  matchType: 'exact' | 'semantic' | 'transferable' | 'missing';
  evidence: string;
}

export interface CandidateScore {
  id: string;
  candidateId: string;
  jobId: string;
  cosineSimilarity: number;
  overallMatchScore: number;
  subScores: ScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  skillMatchDetails?: SkillMatchDetail[];
  aiRationale: string;
  suggestedInterviewQuestions: string[];
  scoredAt: string;
  vectorSource?: 'pinecone' | 'openrouter-embedding' | 'local-semantic';
}

export interface ApiSettings {
  openRouterApiKey: string;
  openRouterModel: string;
  pineconeApiKey: string;
  pineconeEnvironment: string;
  pineconeIndexName: string;
  useLiveApi: boolean;
}

export type ThemeMode = 'dark' | 'light';
export type ActiveTab = 'dashboard' | 'jobs' | 'vectors';
