interface ApiRequest {
  body?: Record<string, unknown> | string;
  method?: string;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

function extractGDriveInfo(url: string): { fileId: string | null; isGoogleDoc: boolean } {
  if (!url) return { fileId: null, isGoogleDoc: false };

  const docMatch = url.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch?.[1]) {
    return { fileId: docMatch[1], isGoogleDoc: true };
  }

  const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileIdMatch?.[1]) {
    return { fileId: fileIdMatch[1], isGoogleDoc: false };
  }

  const idParamMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) {
    return { fileId: idParamMatch[1], isGoogleDoc: false };
  }

  return { fileId: null, isGoogleDoc: false };
}

async function extractPdfTextFromBuffer(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loadingTask = pdfjs.getDocument({ data: bytes, useSystemFonts: true });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    const lines: string[] = [];
    let currentLine: string[] = [];

    for (const item of content.items as Array<{ str?: string; transform?: number[] }>) {
      if (!item.str) continue;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.length > 0) {
          lines.push(currentLine.join(' ').trim());
          currentLine = [];
        }
      }
      currentLine.push(item.str);
      if (y !== null) lastY = y;
    }
    if (currentLine.length > 0) {
      lines.push(currentLine.join(' ').trim());
    }
    pages.push(lines.filter(Boolean).join('\n'));
  }

  return pages.join('\n\n').trim();
}

async function fetchDriveBytes(fileId: string, isGoogleDoc: boolean): Promise<{
  bytes: Uint8Array;
  contentType: string;
}> {
  const initialUrl = isGoogleDoc
    ? `https://docs.google.com/document/d/${fileId}/export?format=txt`
    : `https://drive.google.com/uc?export=download&id=${fileId}`;

  let res = await fetch(initialUrl, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TalentFitResumeParser/1.0)' }
  });
  let contentType = (res.headers.get('content-type') || '').toLowerCase();
  let buf = new Uint8Array(await res.arrayBuffer());

  // Handle Google Drive virus-scan confirmation HTML if triggered
  if (!isGoogleDoc && contentType.includes('text/html')) {
    const html = new TextDecoder().decode(buf);
    const confirmMatch = html.match(/confirm=([0-9A-Za-z_-]+)/);
    const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/);
    if (confirmMatch?.[1] || uuidMatch?.[1]) {
      const confirmUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=${
        confirmMatch?.[1] || 't'
      }${uuidMatch?.[1] ? `&uuid=${uuidMatch[1]}` : ''}`;
      res = await fetch(confirmUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TalentFitResumeParser/1.0)' }
      });
      contentType = (res.headers.get('content-type') || '').toLowerCase();
      buf = new Uint8Array(await res.arrayBuffer());
    }
  }

  if (!res.ok) {
    throw new Error(`Google Drive returned HTTP ${res.status}. Ensure the file is shared as "Anyone with the link".`);
  }

  return { bytes: buf, contentType };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const driveUrl = typeof body.driveUrl === 'string' ? body.driveUrl.trim() : '';

    const { fileId, isGoogleDoc } = extractGDriveInfo(driveUrl);
    if (!fileId) {
      return res.status(400).json({
        error: 'Invalid Google Drive or Google Docs link. Expected /file/d/<ID> or /document/d/<ID>.'
      });
    }

    const { bytes, contentType } = await fetchDriveBytes(fileId, isGoogleDoc);

    const headerStr = new TextDecoder().decode(bytes.slice(0, 16));
    const isPdf = contentType.includes('application/pdf') || headerStr.startsWith('%PDF-');
    const isHtml = contentType.includes('text/html') || headerStr.trimStart().toLowerCase().startsWith('<!doctype') || headerStr.trimStart().toLowerCase().startsWith('<html');

    if (isHtml) {
      return res.status(403).json({
        error:
          'Google Drive returned a login/access page instead of the file. Please set sharing to "Anyone with the link (Viewer)" or upload the PDF file directly.'
      });
    }

    let rawText = '';
    if (isPdf) {
      rawText = await extractPdfTextFromBuffer(bytes);
    } else if (contentType.includes('text/') || contentType.includes('application/json') || isGoogleDoc) {
      rawText = new TextDecoder('utf-8').decode(bytes).trim();
    } else {
      return res.status(415).json({
        error:
          'Unsupported Google Drive file format. Please share a PDF, Google Doc, or plain-text resume, or upload your PDF directly.'
      });
    }

    if (!rawText || rawText.length < 30) {
      return res.status(422).json({
        error:
          'Could not extract readable text from this PDF (it may be a scanned image). Please upload a text-based PDF or paste your resume text.'
      });
    }

    return res.status(200).json({
      fileId,
      rawText: rawText.slice(0, 20000),
      source: isGoogleDoc ? 'google-docs' : 'google-drive-pdf'
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch Google Drive file';
    return res.status(500).json({ error: message });
  }
}
