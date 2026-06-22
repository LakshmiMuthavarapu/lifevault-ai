import { createWorker } from 'tesseract.js';

const PDFJS_VERSION = '3.4.120';
const PDFJS_CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}`;

type PdfPage = {
  getViewport: (options: { scale: number }) => { width: number; height: number };
  render: (options: {
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
  }) => { promise: Promise<void> };
  getTextContent: () => Promise<{ items: Array<{ str: string }> }>;
};

type PdfDocument = {
  numPages: number;
  getPage: (index: number) => Promise<PdfPage>;
};

type PdfJsLib = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (options: { data: Uint8Array }) => { promise: Promise<PdfDocument> };
};

const loadPdfJs = async (): Promise<PdfJsLib> => {
  if (!('pdfjsLib' in window)) {
    const script = document.createElement('script');
    script.src = `${PDFJS_CDN}/pdf.min.js`;
    document.head.appendChild(script);
    await new Promise<void>((resolve, reject) => {
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load pdf.js'));
    });
  }

  const pdfjsLib = (window as unknown as { pdfjsLib: PdfJsLib }).pdfjsLib;
  pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN}/pdf.worker.min.js`;
  return pdfjsLib;
};

const readFileAsArrayBuffer = (file: File | Blob): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });

const extractEmbeddedPdfText = async (data: Uint8Array): Promise<string> => {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  let text = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item) => item.str).join(' ');
    text += `${pageText}\n`;
  }

  return text.trim();
};

const extractPdfTextWithOcr = async (data: Uint8Array): Promise<string> => {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const worker = await createWorker('eng');
  let text = '';

  try {
    const maxPages = Math.min(pdf.numPages, 8);
    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 3 });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) continue;

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, viewport }).promise;

      const { data: result } = await worker.recognize(canvas);
      if (result.text?.trim()) {
        text += `${result.text.trim()}\n`;
      }
    }
  } finally {
    await worker.terminate();
  }

  return text.trim();
};

export const extractTextFromImageFile = async (file: File | Blob): Promise<string> => {
  const worker = await createWorker('eng');
  try {
    const { data: result } = await worker.recognize(file);
    return (result.text || '').trim().substring(0, 10000);
  } finally {
    await worker.terminate();
  }
};

export const extractTextFromPdfFile = async (file: File | Blob): Promise<string> => {
  const buffer = await readFileAsArrayBuffer(file);
  const data = new Uint8Array(buffer);

  let text = '';
  try {
    text = await extractEmbeddedPdfText(data);
  } catch (error) {
    console.warn('[PDF Extraction] Embedded text extraction failed:', error);
  }

  if (text.replace(/\s+/g, '').length >= 200) {
    console.log(`[PDF Extraction] Embedded text found (${text.length} chars)`);
    return text.substring(0, 10000);
  }

  console.log('[PDF Extraction] Embedded text insufficient, running OCR fallback...');
  try {
    const ocrText = await extractPdfTextWithOcr(data);
    if (ocrText.replace(/\s+/g, '').length > 0) {
      console.log(`[PDF Extraction] OCR text found (${ocrText.length} chars)`);
      return ocrText.substring(0, 10000);
    }
  } catch (error) {
    console.warn('[PDF Extraction] OCR fallback failed:', error);
  }

  return text.substring(0, 10000);
};

export const extractTextFromDocumentBlob = async (
  blob: Blob,
  fileName: string
): Promise<string> => {
  const isPdf = blob.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
  if (isPdf) {
    return extractTextFromPdfFile(blob);
  }

  const isImage = blob.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|tiff?)$/i.test(fileName);
  if (isImage) {
    return extractTextFromImageFile(blob);
  }

  const text = await blob.text();
  return text.substring(0, 10000);
};
