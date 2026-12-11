// Turning a PDF or pictures into book pages in the browser, one page at a time, so a book of any length can be
// uploaded without holding it all in memory. Each page becomes a JPEG (PDF pages are drawn at up to 2000 pixels on
// the long side), with a small thumbnail.
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;
const binaryAssets = import.meta.glob('/node_modules/pdfjs-dist/{cmaps,standard_fonts,wasm}/*.{bcmap,ttf,pfb,otf,wasm}', { eager: true, query: '?url', import: 'default' });
class LocalBinaryDataFactory {
  async fetch({ kind, filename }) {
    const directory = { cMapUrl: 'cmaps', standardFontDataUrl: 'standard_fonts', wasmUrl: 'wasm' }[kind];
    const url = binaryAssets[`/node_modules/pdfjs-dist/${directory}/${filename}`];
    if (!url) throw new Error(`PDF resource unavailable: ${filename}`);
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not load a PDF font or image decoder.');
    return new Uint8Array(await response.arrayBuffer());
  }
}

export const PAGE_EDGE = 2000, THUMB_HEIGHT = 240;
// Accepted as they are; other pictures the browser can open (GIF, BMP, AVIF) are converted to JPEG first.
export const DIRECT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_DIRECT_BYTES = 25 * 1024 * 1024;
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif';

const canvasBlob = (canvas, quality = .88) => new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not make a picture of this page.')), 'image/jpeg', quality));
const checkAbort = signal => { if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError'); };

export async function thumbnailOf(source) {
  const canvas = document.createElement('canvas');
  canvas.height = THUMB_HEIGHT;
  canvas.width = Math.max(1, Math.round(source.width / source.height * THUMB_HEIGHT));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await canvasBlob(canvas, .8);
  canvas.width = canvas.height = 0;
  return blob;
}

// Opens a PDF; pages(from) then yields { number, total, image, thumbnail, width, height, text } one by one.
export async function openPdf(file, signal) {
  if (!file?.size) throw new Error('Choose a PDF file.');
  if (!(await file.slice(0, 1024).text()).includes('%PDF-')) throw new Error('This file is not a PDF.');
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useWorkerFetch: false, BinaryDataFactory: LocalBinaryDataFactory, cMapPacked: true, enableXfa: false });
  let locked = false;
  task.onPassword = () => { locked = true; void task.destroy(); };
  signal?.addEventListener('abort', () => { void task.destroy(); }, { once: true });
  let pdf;
  try { pdf = await task.promise; } catch (error) {
    if (locked) throw new Error('This PDF is password protected. Upload an unlocked copy.');
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    throw new Error(error.message || 'This PDF could not be opened.');
  }
  const preferences = await pdf.getViewerPreferences().catch(() => null);
  return {
    total: pdf.numPages,
    rtl: preferences?.Direction === 'R2L',
    async *pages(from = 1) {
      const canvas = document.createElement('canvas');
      try {
        for (let number = from; number <= pdf.numPages; number++) {
          checkAbort(signal);
          const page = await pdf.getPage(number);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(3, PAGE_EDGE / Math.max(base.width, base.height)) });
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport, background: '#ffffff' }).promise;
          checkAbort(signal);
          const image = await canvasBlob(canvas);
          const thumbnail = await thumbnailOf(canvas);
          const content = await page.getTextContent().catch(() => null);
          const text = content ? content.items.map(item => item.str).join(' ').replace(/\s+/g, ' ').trim().slice(0, 4000) : '';
          page.cleanup();
          yield { number, total: pdf.numPages, image, thumbnail, width: canvas.width, height: canvas.height, text };
        }
      } finally {
        canvas.width = canvas.height = 0;
      }
    },
    close: () => task.destroy()
  };
}

// A picture file as a page: JPEG/PNG/WebP up to 25 MB go as they are; others are converted to JPEG.
export async function imagePage(file) {
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error(`“${file.name}” could not be opened. Use JPEG, PNG or WebP (convert HEIC or TIFF pictures to JPEG first).`); }
  try {
    if (bitmap.width > 12000 || bitmap.height > 12000) throw new Error(`“${file.name}” is larger than 12000 pixels on a side. Make it smaller first.`);
    const thumbnail = await thumbnailOf(bitmap);
    if (DIRECT_TYPES.includes(file.type) && file.size <= MAX_DIRECT_BYTES) return { image: file, thumbnail, width: bitmap.width, height: bitmap.height };
    const scale = Math.min(1, 6000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = await canvasBlob(canvas, .9);
    const size = { width: canvas.width, height: canvas.height };
    canvas.width = canvas.height = 0;
    return { image, thumbnail, ...size };
  } finally { bitmap.close?.(); }
}

// Finds the QR codes printed on a page picture: { box: [x, y, w, h] in % of the page, data }. Uses the browser's
// own detector where there is one, else jsQR (each found code is covered and the page searched again).
export async function findQrCodes(url, limit = 8) {
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => reject(new Error('The page picture could not be read.'));
    img.src = url;
  });
  const W = image.naturalWidth, H = image.naturalHeight;
  const toBox = (x0, y0, x1, y1, data) => {
    const pad = Math.max(x1 - x0, y1 - y0) * .06;
    const x = Math.max(0, x0 - pad), y = Math.max(0, y0 - pad);
    return { box: [x / W * 100, y / H * 100, Math.min(W - x, x1 - x0 + 2 * pad) / W * 100, Math.min(H - y, y1 - y0 + 2 * pad) / H * 100].map(value => Math.round(value * 100) / 100), data };
  };
  if ('BarcodeDetector' in window) {
    try {
      const found = await new window.BarcodeDetector({ formats: ['qr_code'] }).detect(image);
      if (found.length) return found.slice(0, limit).map(code => { const b = code.boundingBox; return toBox(b.x, b.y, b.x + b.width, b.y + b.height, code.rawValue); });
    } catch { /* fall back to jsQR */ }
  }
  const { default: jsQR } = await import('jsqr');
  const scale = Math.min(1, 1600 / Math.max(W, H));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const results = [];
  for (let attempt = 0; attempt < limit; attempt++) {
    const data = context.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(data.data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' });
    if (!code) break;
    const points = [code.location.topLeftCorner, code.location.topRightCorner, code.location.bottomLeftCorner, code.location.bottomRightCorner];
    const xs = points.map(point => point.x), ys = points.map(point => point.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    results.push(toBox(x0 / scale, y0 / scale, x1 / scale, y1 / scale, code.data));
    context.fillStyle = '#fff';
    context.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
  }
  canvas.width = canvas.height = 0;
  return results;
}
