const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_PAGES = 5;

/** Rebuilds text lines from PDF fragments; section detection depends on line breaks. */
async function readPdf(file) {
  const pdfjs = await import(`${PDFJS}pdf.min.mjs`);
  pdfjs.GlobalWorkerOptions.workerSrc = `${PDFJS}pdf.worker.min.mjs`;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
  let text = '';
  for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n += 1) {
    const content = await (await pdf.getPage(n)).getTextContent();
    text += content.items.map((item) => item.str + (item.hasEOL ? '\n' : '')).join('') + '\n';
  }
  return text.trim();
}

export async function readFile(file) {
  if (file.size > MAX_BYTES) throw new Error('File is larger than 2 MB.');
  const isPdf = file.name.toLowerCase().endsWith('.pdf');
  let text;
  try {
    text = isPdf ? await readPdf(file) : await file.text();
  } catch {
    throw new Error('Could not read that file. Paste the resume text instead.');
  }
  if (!text.trim()) throw new Error('No text found (a scanned PDF?). Paste the resume text instead.');
  return text;
}
