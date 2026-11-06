import { Candidate } from '../types';

export const INITIAL_CANDIDATES: Candidate[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    fullName: 'Alex Vance',
    email: 'alex.vance@devmail.io',
    phone: '+1 (555) 234-8901',
    linkedInUrl: 'https://linkedin.com/in/alexvance-dev',
    githubUrl: 'https://github.com/alexvance',
    gdriveLink: 'https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9_alex_vance_resume.pdf/view',
    fileName: 'Alex_Vance_Senior_FullStack.pdf',
    yearsExperience: 5.5,
    skills: ['React', 'TypeScript', 'Node.js', 'OpenRouter', 'PostgreSQL', 'Tailwind CSS', 'Git', 'Docker', 'GraphQL'],
    education: [
      {
        institution: 'University of California, Berkeley',
        degree: 'B.S. Computer Science',
        year: '2019'
      }
    ],
    workHistory: [
      {
        company: 'Nexus AI Solutions',
        role: 'Senior Full Stack Developer',
        duration: '2022 - Present',
        highlights: [
          'Architected RAG resume scoring pipeline reducing recruiter screening time by 75%.',
          'Integrated pgvector index for searching 100k+ candidate profiles with sub-50ms latency.',
          'Built responsive React/TypeScript UI systems.'
        ]
      },
      {
        company: 'CloudScale Labs',
        role: 'Software Engineer',
        duration: '2019 - 2022',
        highlights: [
          'Developed Node.js microservices and PostgreSQL database schemas.',
          'Maintained 99.9% uptime across production Vercel web applications.'
        ]
      }
    ],
    rawText: `Alex Vance | Senior Full Stack Developer | alex.vance@devmail.io | +1 (555) 234-8901
GitHub: https://github.com/alexvance | LinkedIn: linkedin.com/in/alexvance-dev
SUMMARY: Experienced Full-Stack Software Engineer with 5.5 years specializing in React, TypeScript, Node.js, PostgreSQL, and OpenRouter LLM pipelines.
SKILLS: React, TypeScript, Node.js, Express, OpenRouter, PostgreSQL, MongoDB, Docker, Git, Tailwind CSS, REST & GraphQL APIs.
EXPERIENCE:
Nexus AI Solutions - Senior Full Stack Developer (2022 - Present)
- Built vector search scoring engine matching job descriptions with candidate resumes using cosine similarity.
- Leveraged OpenRouter LLM APIs for automated skill gap extraction.
CloudScale Labs - Software Engineer (2019 - 2022)
- Built scalable React applications and REST APIs in Node.js & PostgreSQL.
EDUCATION: B.S. Computer Science, UC Berkeley (2019)`,
    createdAt: '2026-04-05T10:30:00Z'
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    fullName: 'Sophia Chen',
    email: 'sophia.chen@ai-innovate.org',
    phone: '+1 (555) 987-6543',
    linkedInUrl: 'https://linkedin.com/in/sophiachen-ml',
    githubUrl: 'https://github.com/sophiachen-ai',
    gdriveLink: 'https://drive.google.com/file/d/1X9Y8Z7W6V5U4T3S2_sophia_chen_resume.pdf/view',
    fileName: 'Sophia_Chen_AI_ML_Engineer.pdf',
    yearsExperience: 4.0,
    skills: ['Python', 'OpenRouter', 'LangChain', 'Vector Search', 'TypeScript', 'Node.js', 'PyTorch', 'FastAPI'],
    education: [
      {
        institution: 'Stanford University',
        degree: 'M.S. Artificial Intelligence',
        year: '2021'
      }
    ],
    workHistory: [
      {
        company: 'Synthetix AI',
        role: 'AI / ML Engineer',
        duration: '2021 - Present',
        highlights: [
          'Deployed multi-tenant vector embedding indexes with OpenRouter LLM orchestration.',
          'Built semantic resume parser extracting skills, experience timelines, and domain match ratios.',
          'Authored high-throughput FastAPI and Node.js REST services.'
        ]
      }
    ],
    rawText: `Sophia Chen | AI/ML Engineer | sophia.chen@ai-innovate.org | Stanford M.S. AI
Specialist in Vector Search, OpenRouter multi-LLM routing, Python, FastAPI, LangChain, TypeScript, and semantic text embeddings.`,
    createdAt: '2026-04-12T14:15:00Z'
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    fullName: 'Marcus Rivera',
    email: 'marcus.r@frontendcraft.com',
    phone: '+1 (555) 456-7890',
    linkedInUrl: 'https://linkedin.com/in/marcusrivera-ui',
    githubUrl: 'https://github.com/mrivera-ui',
    gdriveLink: 'https://drive.google.com/file/d/1M2R3V4A5B6C7D8E9_marcus_rivera_resume.pdf/view',
    fileName: 'Marcus_Rivera_Lead_Frontend.pdf',
    yearsExperience: 6.0,
    skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Web Vitals', 'State Management', 'Figma', 'Jest'],
    education: [
      {
        institution: 'University of Washington',
        degree: 'B.S. Informatics / Human-Computer Interaction',
        year: '2018'
      }
    ],
    workHistory: [
      {
        company: 'DesignFlow Inc',
        role: 'Lead Frontend Developer',
        duration: '2020 - Present',
        highlights: [
          'Spearheaded design system UI library used by over 50 engineers.',
          'Optimized React web applications achieving 98+ Google Lighthouse scores.'
        ]
      }
    ],
    rawText: `Marcus Rivera | Lead Frontend Developer | React, TypeScript, Next.js, Tailwind CSS, Web Vitals, State Management, Figma, Jest.`,
    createdAt: '2026-04-18T09:00:00Z'
  }
];
