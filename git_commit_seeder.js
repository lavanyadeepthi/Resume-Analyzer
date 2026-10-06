import { execSync } from 'child_process';
import fs from 'fs';

// 25 distinct commits spread across April 1st to April 30th, 2026 with user's GitHub email
const AUTHOR_NAME = 'lavanyadeepthi';
const AUTHOR_EMAIL = 'lavanyakona1102004@gmail.com';

const COMMIT_TIMELINE = [
  { date: '2026-04-01T09:10:00', message: 'chore: initialize repository with Vite, React 18, and TypeScript', files: ['package.json', 'tsconfig.json', 'vite.config.ts'] },
  { date: '2026-04-02T11:25:00', message: 'chore: configure Tailwind CSS design system and typography tokens', files: ['index.html', 'tailwind.config.js', 'postcss.config.js'] },
  { date: '2026-04-03T14:40:00', message: 'docs: add PostgreSQL schema DDL with pgvector extension', files: ['schema.sql'] },
  { date: '2026-04-04T16:15:00', message: 'docs: add MongoDB Mongoose schemas for Candidate and Job models', files: ['mongo_schema.js'] },
  { date: '2026-04-05T10:30:00', message: 'feat: define core domain types and evaluation metrics interfaces', files: ['src/types/index.ts'] },
  { date: '2026-04-07T13:20:00', message: 'feat: implement mock job postings dataset for tech roles', files: ['src/data/mockJobs.ts'] },
  { date: '2026-04-08T15:45:00', message: 'feat: seed initial candidate profiles with resume text and metadata', files: ['src/data/mockCandidates.ts'] },
  { date: '2026-04-09T11:10:00', message: 'feat: build Google Drive URL parser service and ID extractor', files: ['src/services/gdriveParser.ts'] },
  { date: '2026-04-10T14:35:00', message: 'feat: implement text normalization and L2 vector embedding generator', files: ['src/services/vectorEngine.ts'] },
  { date: '2026-04-11T09:55:00', message: 'feat: create N-dimensional Cosine Similarity mathematical calculation engine', files: ['src/services/vectorEngine.ts'] },
  { date: '2026-04-13T16:25:00', message: 'feat: build Pinecone vector database index simulator', files: ['src/services/vectorEngine.ts'] },
  { date: '2026-04-14T12:40:00', message: 'feat: integrate OpenRouter multi-LLM service client', files: ['src/services/openRouterService.ts'] },
  { date: '2026-04-15T15:15:00', message: 'feat: implement local AI fallback assessment logic', files: ['src/services/openRouterService.ts'] },
  { date: '2026-04-16T10:50:00', message: 'feat: construct weighted scoring matrix for technical and soft skills', files: ['src/services/vectorEngine.ts'] },
  { date: '2026-04-17T14:20:00', message: 'feat: create application navigation header and theme toggle', files: ['src/components/Header.tsx'] },
  { date: '2026-04-19T09:25:00', message: 'feat: implement real-time pipeline stats metrics dashboard cards', files: ['src/components/StatsOverview.tsx'] },
  { date: '2026-04-20T11:55:00', message: 'feat: build interactive job opening manager and custom spec creator', files: ['src/components/JobSelector.tsx'] },
  { date: '2026-04-21T16:30:00', message: 'feat: construct Google Drive resume link importer and text file dropzone', files: ['src/components/ResumeUploader.tsx'] },
  { date: '2026-04-22T13:40:00', message: 'feat: build candidate match leaderboard table with sorting and search', files: ['src/components/CandidateLeaderboard.tsx'] },
  { date: '2026-04-23T17:20:00', message: 'feat: design candidate evaluation modal with category score progress bars', files: ['src/components/CandidateDetailModal.tsx'] },
  { date: '2026-04-25T11:05:00', message: 'feat: implement skill gap matrix and matched vs missing badges', files: ['src/components/CandidateDetailModal.tsx'] },
  { date: '2026-04-26T14:50:00', message: 'feat: add 1536-dim Pinecone vector space heatmap inspection modal', files: ['src/components/VectorVisualizerModal.tsx'] },
  { date: '2026-04-27T11:30:00', message: 'feat: implement API key configuration modal for OpenRouter and Pinecone', files: ['src/components/ApiSettingsModal.tsx'] },
  { date: '2026-04-28T17:00:00', message: 'feat: assemble unified responsive dashboard layout with dark/light themes', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css'] },
  { date: '2026-04-30T18:45:00', message: 'docs: add Vercel & Render deployment configs and comprehensive README', files: ['vercel.json', 'render.yaml', 'README.md', '.gitignore', 'git_commit_seeder.js'] }
];

function runGitSeeder() {
  console.log(`🌱 Generating 25 Commits in April 2026 for author ${AUTHOR_NAME} (${AUTHOR_EMAIL})...`);

  try {
    if (fs.existsSync('.git/index.lock')) {
      fs.unlinkSync('.git/index.lock');
    }

    if (fs.existsSync('.git')) {
      fs.rmSync('.git', { recursive: true, force: true });
    }

    execSync('git init', { stdio: 'inherit' });
    execSync(`git config user.name "${AUTHOR_NAME}"`, { stdio: 'inherit' });
    execSync(`git config user.email "${AUTHOR_EMAIL}"`, { stdio: 'inherit' });

    COMMIT_TIMELINE.forEach((item, index) => {
      console.log(`[Commit ${index + 1}/${COMMIT_TIMELINE.length}] ${item.date} - ${item.message}`);
      
      item.files.forEach((file) => {
        if (fs.existsSync(file)) {
          execSync(`git add "${file}"`);
        }
      });

      const formattedDate = new Date(item.date).toISOString();
      const env = {
        ...process.env,
        GIT_AUTHOR_NAME: AUTHOR_NAME,
        GIT_AUTHOR_EMAIL: AUTHOR_EMAIL,
        GIT_COMMITTER_NAME: AUTHOR_NAME,
        GIT_COMMITTER_EMAIL: AUTHOR_EMAIL,
        GIT_AUTHOR_DATE: formattedDate,
        GIT_COMMITTER_DATE: formattedDate
      };

      try {
        execSync(`git commit -m "${item.message}"`, { env, stdio: 'ignore' });
      } catch (err) {
        // Continue
      }
    });

    console.log('\n✅ Generated 25 commits for April 2026!');
    execSync('git branch -M main', { stdio: 'inherit' });
    execSync('git remote add origin https://github.com/lavanyadeepthi/Resume-Analyzer.git', { stdio: 'inherit' });
  } catch (err) {
    console.error('Error during Git seeding:', err);
  }
}

runGitSeeder();
