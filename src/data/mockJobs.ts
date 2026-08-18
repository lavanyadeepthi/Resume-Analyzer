import { JobDescription } from '../types';

export const INITIAL_JOBS: JobDescription[] = [
  {
    id: 'job-1',
    title: 'Senior Full-Stack Engineer (React & Node.js)',
    department: 'Engineering',
    location: 'Remote / San Francisco',
    minExperienceYears: 4,
    requiredSkills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'REST API', 'Git', 'Tailwind CSS'],
    preferredSkills: ['Pinecone', 'OpenAI API', 'Docker', 'GraphQL', 'AWS'],
    description: `We are looking for a Senior Full-Stack Engineer with strong mastery over React, TypeScript, and Node.js to architect modern AI-integrated platforms.
Key Responsibilities:
- Design and implement scalable frontend workflows in React & TypeScript.
- Build Node.js backend services and SQL/NoSQL data models.
- Integrate vector search infrastructure (Pinecone/Weaviate) and LLMs (OpenRouter/OpenAI).
- Optimize web applications for performance, security, and responsive UI.`,
    weights: {
      technicalSkills: 40,
      experience: 30,
      softSkills: 15,
      education: 15
    }
  },
  {
    id: 'job-2',
    title: 'AI / ML Solutions Engineer',
    department: 'AI Lab',
    location: 'Hybrid / New York',
    minExperienceYears: 3,
    requiredSkills: ['Python', 'Pinecone', 'OpenRouter', 'LangChain', 'Vector Search', 'TypeScript', 'Node.js'],
    preferredSkills: ['FastAPI', 'PyTorch', 'Embeddings', 'RAG Architectures', 'React'],
    description: `Join our AI Lab to build cutting-edge Retrieval-Augmented Generation (RAG) products and LLM agent toolchains.
Key Responsibilities:
- Implement vector database indexing pipelines using Pinecone.
- Benchmark and integrate open & proprietary models via OpenRouter.
- Build interactive developer tooling and dashboard UIs in React.`,
    weights: {
      technicalSkills: 50,
      experience: 25,
      softSkills: 15,
      education: 10
    }
  },
  {
    id: 'job-3',
    title: 'Lead Frontend Developer',
    department: 'Product UI',
    location: 'Remote',
    minExperienceYears: 5,
    requiredSkills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Web Vitals', 'State Management'],
    preferredSkills: ['Figma', 'System Design', 'Micro-Frontends', 'Jest', 'Cypress'],
    description: `Lead our UI engineering squad to create state-of-the-art web interfaces with exceptional design system hygiene and micro-animations.`,
    weights: {
      technicalSkills: 45,
      experience: 30,
      softSkills: 15,
      education: 10
    }
  }
];
