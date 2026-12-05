import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { normalizeResumeText } from './vectorEngine';

export { normalizeResumeText };

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Extracts readable text line-by-line from an uploaded PDF, TXT, or Markdown resume file.
 */
export async function extractTextFromResumeFile(file: File): Promise<string> {
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith('.txt') || fileName.endsWith('.md') || file.type === 'text/plain') {
    const text = normalizeResumeText(await file.text());
    if (text.length < 20) {
      throw new Error('The uploaded text file appears to be empty.');
    }
    return text.slice(0, 25000);
  }

  if (fileName.endsWith('.pdf') || file.type === 'application/pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise;

    const pages: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      let lastY: number | null = null;
      const lines: string[] = [];
      let currentLine: string[] = [];

      for (const item of textContent.items as Array<{
        str?: string;
        transform?: number[];
        hasEOL?: boolean;
      }>) {
        const str = item.str ?? '';
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
          if (currentLine.length > 0) {
            lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
            currentLine = [];
          }
        }

        if (str) {
          currentLine.push(str);
        }

        if (item.hasEOL && currentLine.length > 0) {
          lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
          currentLine = [];
          lastY = null;
          continue;
        }

        if (y !== null) lastY = y;
      }

      if (currentLine.length > 0) {
        lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
      }

      pages.push(lines.filter(Boolean).join('\n'));
    }

    const fullText = normalizeResumeText(pages.join('\n\n'));
    if (fullText.length < 25) {
      throw new Error(
        'No readable text could be extracted from this PDF (it may be a scanned image PDF). Please paste the resume text directly.'
      );
    }

    return fullText.slice(0, 25000);
  }

  throw new Error('Unsupported file type. Please upload a PDF (.pdf) or text (.txt, .md) resume.');
}
