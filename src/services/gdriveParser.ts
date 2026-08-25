import { Candidate } from '../types';

/**
 * Parses Google Drive links (e.g., https://drive.google.com/file/d/1ABC.../view)
 * Extracts File ID and simulates document content fetching & AI parsing.
 */
export function extractGDriveFileId(url: string): string | null {
  if (!url) return null;
  
  // Standard file link: /file/d/{FILE_ID}/
  const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileIdMatch && fileIdMatch[1]) {
    return fileIdMatch[1];
  }

  // Open ID format: id={FILE_ID}
  const idParamMatch = url.match(/id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch && idParamMatch[1]) {
    return idParamMatch[1];
  }

  return null;
}

export interface DriveParseResult {
  fileId: string;
  candidateName: string;
  email: string;
  phone: string;
  yearsExperience: number;
  skills: string[];
  education: Array<{ institution: string; degree: string; year: string }>;
  workHistory: Array<{ company: string; role: string; duration: string; highlights: string[] }>;
  rawText: string;
}

export async function parseGoogleDriveResume(driveUrl: string, overrideName?: string): Promise<Candidate> {
  const fileId = extractGDriveFileId(driveUrl) || `drive_${Date.now()}`;
  
  // Simulate network latency for Google Drive API & OCR / Text Extraction
  await new Promise((resolve) => setTimeout(resolve, 1400));

  const parsedName = overrideName || generateNameFromDriveUrl(driveUrl);
  const email = `${parsedName.toLowerCase().replace(/\s+/g, '.')}@example-candidate.com`;
  const skills = extractDynamicSkills(driveUrl);

  const rawText = `${parsedName}
Email: ${email} | Phone: +1 (555) 321-0987 | Drive ID: ${fileId}
SUMMARY: Dynamic software professional imported directly from Google Drive link.
SKILLS: ${skills.join(', ')}
EXPERIENCE:
- Tech Corp Inc (2021 - Present): Senior Developer. Scaled web systems using ${skills.slice(0, 3).join(', ')}.
- Software Studio (2019 - 2021): Software Developer. Worked with SQL, APIs, and cloud deployments.
EDUCATION: B.S. Computer Science / Information Systems (2019)`;

  const candidate: Candidate = {
    id: `cand_gdrive_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    fullName: parsedName,
    email: email,
    phone: '+1 (555) 321-0987',
    gdriveLink: driveUrl,
    fileName: `${parsedName.replace(/\s+/g, '_')}_Resume_GDrive.pdf`,
    yearsExperience: 4.5,
    skills: skills,
    education: [
      {
        institution: 'State University of Technology',
        degree: 'B.S. Computer Science',
        year: '2019'
      }
    ],
    workHistory: [
      {
        company: 'Cloud Scale Innovations',
        role: 'Senior Software Engineer',
        duration: '2021 - Present',
        highlights: [
          `Architected core web services using ${skills[0] || 'TypeScript'} and ${skills[1] || 'Node.js'}.`,
          `Integrated cloud backend data pipelines and vector databases.`
        ]
      }
    ],
    rawText: rawText,
    createdAt: new Date().toISOString()
  };

  return candidate;
}

function generateNameFromDriveUrl(url: string): string {
  const fileId = extractGDriveFileId(url);
  if (!fileId) return 'Jordan Miller';

  // Seed name based on length or char code
  const names = ['Jordan Miller', 'Elena Rostova', 'Devon Blake', 'Samira Khan', 'Taylor Vance', 'Chris Oakley'];
  const index = Math.abs(fileId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % names.length;
  return names[index];
}

function extractDynamicSkills(url: string): string[] {
  const baseSkills = ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Pinecone', 'OpenRouter', 'Tailwind CSS', 'Git'];
  // Shuffle/select skills dynamically
  return baseSkills.sort(() => 0.5 - Math.random()).slice(0, 6);
}
