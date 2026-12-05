import { ApiSettings, Candidate } from '../types';
import { supabase } from './supabaseClient';
import { generateUuid } from './supabaseApi';
import { generateSemanticEmbedding, parseResumeTextWithOpenRouter } from './openRouterService';
import { extractTextFromResumeFile } from './pdfParser';

/**
 * Extracts a Google Drive / Google Docs file ID from shareable URLs.
 */
export function extractGDriveFileId(url: string): string | null {
  if (!url) return null;

  const docMatch = url.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch?.[1]) {
    return docMatch[1];
  }

  const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileIdMatch?.[1]) {
    return fileIdMatch[1];
  }

  const idParamMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) {
    return idParamMatch[1];
  }

  return null;
}

function decodeBase64PdfToFile(base64: string, fileId: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], `GoogleDrive_${fileId}.pdf`, { type: 'application/pdf' });
}

export async function parseGoogleDriveResume(
  driveUrl: string,
  overrideName: string | undefined,
  apiSettings: ApiSettings
): Promise<Candidate> {
  const cleanUrl = driveUrl.trim();
  const fileId = extractGDriveFileId(cleanUrl);
  if (!fileId) {
    throw new Error(
      'Please enter a valid Google Drive file or Google Docs link (e.g. https://drive.google.com/file/d/<ID>/view).'
    );
  }

  let extractedText = '';

  // 1. Try Vercel Serverless Function `/api/gdrive-parse` (supports PDFs & Google Docs)
  try {
    const res = await fetch('/api/gdrive-parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ driveUrl: cleanUrl })
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('application/json')) {
      const payload = (await res.json()) as {
        rawText?: string;
        pdfBase64?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload.error || `Google Drive import failed (HTTP ${res.status}).`);
      }
      if (payload.rawText && payload.rawText.trim().length > 20) {
        extractedText = payload.rawText.trim();
      } else if (payload.pdfBase64) {
        const pdfFile = decodeBase64PdfToFile(payload.pdfBase64, fileId);
        extractedText = await extractTextFromResumeFile(pdfFile);
      }
    }
  } catch (err) {
    if (
      err instanceof Error &&
      !err.message.includes('Failed to fetch') &&
      !err.message.includes('Unexpected token')
    ) {
      throw err;
    }
  }

  // 2. Fallback to Supabase Edge Function `gdrive-parse` if `/api/gdrive-parse` is unavailable (e.g. local Vite dev)
  if (!extractedText) {
    try {
      const { data, error } = await supabase.functions.invoke('gdrive-parse', {
        body: { driveUrl: cleanUrl, overrideName }
      });

      if (!error && data && typeof data.raw_text === 'string' && !data.raw_text.includes('Cloud Scale Innovations')) {
        extractedText = data.raw_text;
      }
    } catch {
      // Ignore if edge function isn't deployed
    }
  }

  if (!extractedText) {
    throw new Error(
      'Could not read the resume content from this Google Drive link. Ensure the file is shared as "Anyone with the link (Viewer)" or use the "Upload PDF" tab.'
    );
  }

  const parsed = await parseResumeTextWithOpenRouter(extractedText, overrideName, apiSettings);
  const projectSummary = parsed.workHistory
    .map((w) => `${w.role} (${(w.technologies || []).join(', ')}): ${w.highlights.join(' ')}`)
    .join('\n');
  const embedding = await generateSemanticEmbedding(
    `${parsed.fullName}\nSkills: ${parsed.skills.join(', ')}\nProjects & Experience:\n${projectSummary}\n${extractedText}`,
    apiSettings
  );

  return {
    id: generateUuid(),
    fullName: parsed.fullName,
    email: parsed.email,
    phone: parsed.phone,
    linkedInUrl: parsed.linkedInUrl,
    githubUrl: parsed.githubUrl,
    gdriveLink: cleanUrl,
    fileName: `${parsed.fullName.replace(/\s+/g, '_')}_Resume.pdf`,
    yearsExperience: parsed.yearsExperience,
    skills: parsed.skills,
    education: parsed.education,
    workHistory: parsed.workHistory,
    rawText: extractedText,
    embedding,
    createdAt: new Date().toISOString()
  };
}
