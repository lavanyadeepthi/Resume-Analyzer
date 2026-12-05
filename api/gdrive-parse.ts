declare const Buffer: {
  from(data: Uint8Array): { toString(encoding: string): string };
};

interface ApiRequest {
  body?: Record<string, unknown> | string;
  method?: string;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

function extractGDriveInfo(url: string): {
  fileId: string | null;
  isGoogleDoc: boolean;
  isFolder: boolean;
} {
  if (!url) return { fileId: null, isGoogleDoc: false, isFolder: false };

  if (/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//i.test(url)) {
    return { fileId: null, isGoogleDoc: false, isFolder: true };
  }

  const docMatch = url.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch?.[1]) {
    return { fileId: docMatch[1], isGoogleDoc: true, isFolder: false };
  }

  const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileIdMatch?.[1]) {
    return { fileId: fileIdMatch[1], isGoogleDoc: false, isFolder: false };
  }

  const idParamMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) {
    return { fileId: idParamMatch[1], isGoogleDoc: false, isFolder: false };
  }

  return { fileId: null, isGoogleDoc: false, isFolder: false };
}

async function extractPdfTextFromBuffer(bytes: Uint8Array): Promise<string> {
  // Explicitly import and register pdf.worker.mjs so Vercel's nft bundler includes it
  // and pdfjs uses globalThis.pdfjsWorker without a dynamic file import at runtime.
  const [pdfjs, pdfjsWorker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.mjs')
  ]);

  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;

  const loadingTask = pdfjs.getDocument({
    data: bytes,
    useSystemFonts: true,
    disableFontFace: true
  });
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

function isHtmlPayload(contentType: string, bytes: Uint8Array): boolean {
  const headerStr = new TextDecoder().decode(bytes.slice(0, 64)).trimStart().toLowerCase();
  return (
    contentType.includes('text/html') ||
    headerStr.startsWith('<!doctype') ||
    headerStr.startsWith('<html')
  );
}

async function fetchDriveBytes(fileId: string, isGoogleDoc: boolean): Promise<{
  bytes: Uint8Array;
  contentType: string;
}> {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  };

  const initialUrl = isGoogleDoc
    ? `https://docs.google.com/document/d/${fileId}/export?format=txt`
    : `https://drive.google.com/uc?export=download&id=${fileId}`;

  let res = await fetch(initialUrl, { redirect: 'follow', headers });
  let contentType = (res.headers.get('content-type') || '').toLowerCase();
  let buf = new Uint8Array(await res.arrayBuffer());

  // Handle Google Drive virus-scan / download-warning interstitial HTML
  if (!isGoogleDoc && isHtmlPayload(contentType, buf)) {
    const html = new TextDecoder().decode(buf);
    const isVirusWarning =
      /download-form|drive\.usercontent\.google\.com|virus scan warning|uc-download-link/i.test(html);

    if (isVirusWarning) {
      const confirmQueryMatch = html.match(/confirm=([0-9A-Za-z_-]+)/);
      const confirmInputMatch = html.match(/name="confirm"\s+value="([^"]+)"/i);
      const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/i);
      const confirmVal = confirmQueryMatch?.[1] || confirmInputMatch?.[1] || 't';
      const confirmUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=${encodeURIComponent(
        confirmVal
      )}${uuidMatch?.[1] ? `&uuid=${encodeURIComponent(uuidMatch[1])}` : ''}`;

      res = await fetch(confirmUrl, { redirect: 'follow', headers });
      contentType = (res.headers.get('content-type') || '').toLowerCase();
      buf = new Uint8Array(await res.arrayBuffer());
    }
  }

  if (!res.ok) {
    throw new Error(
      `Google Drive returned HTTP ${res.status}. Ensure sharing is set to "Anyone with the link (Viewer)".`
    );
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

    const { fileId, isGoogleDoc, isFolder } = extractGDriveInfo(driveUrl);
    if (isFolder) {
      return res.status(400).json({
        error: 'That is a Google Drive folder link. Please share a link to an individual resume file.'
      });
    }

    if (!fileId) {
      return res.status(400).json({
        error: 'Invalid Google Drive or Google Docs link. Expected /file/d/<ID> or /document/d/<ID>.'
      });
    }

    const { bytes, contentType } = await fetchDriveBytes(fileId, isGoogleDoc);

    const headerStr = new TextDecoder().decode(bytes.slice(0, 16));
    const isPdf = contentType.includes('application/pdf') || headerStr.startsWith('%PDF-');
    const isHtml = isHtmlPayload(contentType, bytes);

    if (isHtml) {
      return res.status(403).json({
        error:
          'Google Drive returned a login or access-denied page instead of the file. Please set sharing to "Anyone with the link (Viewer)" or upload the PDF file directly.'
      });
    }

    if (isPdf) {
      try {
        const rawText = await extractPdfTextFromBuffer(bytes);
        if (rawText && rawText.length >= 30) {
          return res.status(200).json({
            fileId,
            rawText: rawText.slice(0, 20000),
            source: 'google-drive-pdf'
          });
        }
      } catch {
        // Fall through to returning raw PDF bytes so the browser pdf.js worker can extract text reliably
      }

      if (bytes.length > 0 && bytes.length <= 3_500_000) {
        return res.status(200).json({
          fileId,
          pdfBase64: Buffer.from(bytes).toString('base64'),
          source: 'google-drive-pdf-bytes'
        });
      }

      return res.status(422).json({
        error:
          'Could not extract readable text from this PDF (it may be a scanned image or exceed 3.5 MB). Please upload the PDF directly or paste your resume text.'
      });
    }

    if (contentType.includes('text/') || contentType.includes('application/json') || isGoogleDoc) {
      const rawText = new TextDecoder('utf-8').decode(bytes).trim();
      if (!rawText || rawText.length < 30) {
        return res.status(422).json({
          error:
            'The shared Google Doc or text file appears to be empty. Please verify its contents or paste your resume text.'
        });
      }
      return res.status(200).json({
        fileId,
        rawText: rawText.slice(0, 20000),
        source: isGoogleDoc ? 'google-docs' : 'google-drive-text'
      });
    }

    return res.status(415).json({
      error:
        'Unsupported Google Drive file format. Please share a PDF, Google Doc, or plain-text resume, or upload your PDF directly.'
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch Google Drive file';
    return res.status(500).json({ error: message });
  }
}
