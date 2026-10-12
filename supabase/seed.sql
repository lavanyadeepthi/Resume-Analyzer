-- Seed initial jobs and candidates with valid UUIDs

INSERT INTO jobs (id, title, department, location, min_experience_years, required_skills, preferred_skills, weights, description)
VALUES
(
    '11111111-1111-4111-8111-111111111101',
    'Senior Full-Stack Engineer (React & Node.js)',
    'Engineering',
    'Remote / San Francisco',
    4,
    ARRAY['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'REST API', 'Git', 'Tailwind CSS'],
    ARRAY['OpenAI API', 'Docker', 'GraphQL', 'AWS'],
    '{"technicalSkills": 40, "experience": 30, "softSkills": 15, "education": 15}'::jsonb,
    'We are looking for a Senior Full-Stack Engineer with strong mastery over React, TypeScript, and Node.js to architect modern AI-integrated platforms.'
),
(
    '11111111-1111-4111-8111-111111111102',
    'AI / ML Solutions Engineer',
    'AI Lab',
    'Hybrid / New York',
    3,
    ARRAY['Python', 'OpenRouter', 'LangChain', 'Vector Search', 'TypeScript', 'Node.js'],
    ARRAY['FastAPI', 'PyTorch', 'Embeddings', 'RAG Architectures', 'React'],
    '{"technicalSkills": 50, "experience": 25, "softSkills": 15, "education": 10}'::jsonb,
    'Join our AI Lab to build Retrieval-Augmented Generation (RAG) products, vector indexing pipelines, and LLM agent toolchains.'
),
(
    '11111111-1111-4111-8111-111111111103',
    'Lead Frontend Developer',
    'Product UI',
    'Remote',
    5,
    ARRAY['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Web Vitals', 'State Management'],
    ARRAY['Figma', 'System Design', 'Jest', 'Cypress'],
    '{"technicalSkills": 45, "experience": 30, "softSkills": 15, "education": 10}'::jsonb,
    'Lead our UI engineering squad to create responsive web interfaces with exceptional design system hygiene and performance.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO candidates (id, full_name, email, phone, linkedin_url, github_url, gdrive_link, file_name, years_experience, skills, education, work_history, raw_text)
VALUES
(
    '22222222-2222-4222-8222-222222222201',
    'Alex Vance',
    'alex.vance@devmail.io',
    '+1 (555) 234-8901',
    'https://linkedin.com/in/alexvance-dev',
    'https://github.com/alexvance',
    'https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9_alex_vance_resume.pdf/view',
    'Alex_Vance_Senior_FullStack.pdf',
    5.5,
    ARRAY['React', 'TypeScript', 'Node.js', 'OpenRouter', 'PostgreSQL', 'Tailwind CSS', 'Git', 'Docker', 'GraphQL'],
    '[{"institution":"University of California, Berkeley","degree":"B.S. Computer Science","year":"2019"}]'::jsonb,
    '[{"company":"Nexus AI Solutions","role":"Senior Full Stack Developer","duration":"2022 - Present","highlights":["Architected RAG resume scoring pipeline reducing recruiter screening time by 75%.","Integrated pgvector index for searching 100k+ candidate profiles with sub-50ms latency."]},{"company":"CloudScale Labs","role":"Software Engineer","duration":"2019 - 2022","highlights":["Developed Node.js microservices and PostgreSQL database schemas."]}]'::jsonb,
    'Alex Vance | Senior Full Stack Developer | React, TypeScript, Node.js, PostgreSQL, OpenRouter, Docker, Git, Tailwind CSS.'
),
(
    '22222222-2222-4222-8222-222222222202',
    'Sophia Chen',
    'sophia.chen@ai-innovate.org',
    '+1 (555) 987-6543',
    'https://linkedin.com/in/sophiachen-ml',
    'https://github.com/sophiachen-ai',
    'https://drive.google.com/file/d/1X9Y8Z7W6V5U4T3S2_sophia_chen_resume.pdf/view',
    'Sophia_Chen_AI_ML_Engineer.pdf',
    4.0,
    ARRAY['Python', 'OpenRouter', 'LangChain', 'Vector Search', 'TypeScript', 'Node.js', 'PyTorch', 'FastAPI'],
    '[{"institution":"Stanford University","degree":"M.S. Artificial Intelligence","year":"2021"}]'::jsonb,
    '[{"company":"Synthetix AI","role":"AI / ML Engineer","duration":"2021 - Present","highlights":["Deployed multi-tenant vector embedding indexes with OpenRouter LLM orchestration.","Built semantic resume parser extracting skills and experience timelines."]}]'::jsonb,
    'Sophia Chen | AI/ML Engineer | Vector Search, OpenRouter, Python, FastAPI, LangChain, TypeScript, Node.js.'
),
(
    '22222222-2222-4222-8222-222222222203',
    'Marcus Rivera',
    'marcus.r@frontendcraft.com',
    '+1 (555) 456-7890',
    'https://linkedin.com/in/marcusrivera-ui',
    'https://github.com/mrivera-ui',
    'https://drive.google.com/file/d/1M2R3V4A5B6C7D8E9_marcus_rivera_resume.pdf/view',
    'Marcus_Rivera_Lead_Frontend.pdf',
    6.0,
    ARRAY['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Web Vitals', 'State Management', 'Figma', 'Jest'],
    '[{"institution":"University of Washington","degree":"B.S. Informatics / Human-Computer Interaction","year":"2018"}]'::jsonb,
    '[{"company":"DesignFlow Inc","role":"Lead Frontend Developer","duration":"2020 - Present","highlights":["Spearheaded design system UI library used by over 50 engineers.","Optimized React web applications achieving 98+ Google Lighthouse scores."]}]'::jsonb,
    'Marcus Rivera | Lead Frontend Developer | React, TypeScript, Next.js, Tailwind CSS, Web Vitals, State Management.'
)
ON CONFLICT (id) DO NOTHING;
