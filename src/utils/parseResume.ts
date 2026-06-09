export async function parseResumeFile(file: File): Promise<string> {
  if (file.name.toLowerCase().endsWith('.pdf')) {
    return parsePdf(file);
  } else if (file.name.toLowerCase().endsWith('.docx')) {
    return parseDocx(file);
  }
  throw new Error('Unsupported file type. Please upload a .pdf or .docx file.');
}

async function parsePdf(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');

  // v3 uses .js (not .mjs) worker — CDN avoids all Vite bundling issues
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`;

  const arrayBuffer = await file.arrayBuffer();

  let pdf: Awaited<ReturnType<typeof pdfjsLib.getDocument>['promise']>;
  try {
    pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  } catch (err) {
    throw new Error(
      `Could not read PDF — make sure it is not password-protected or corrupted. (${err instanceof Error ? err.message : String(err)})`
    );
  }

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? (item as { str: string }).str : ''))
      .filter(Boolean)
      .join(' ');
    pages.push(pageText);
  }

  const text = pages.join('\n\n').replace(/\s{3,}/g, '\n\n').trim();
  if (!text) {
    throw new Error(
      'PDF parsed but no text found — it may be a scanned image. Try a text-based PDF or convert to .docx.'
    );
  }
  return text;
}

async function parseDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value.trim();
}
