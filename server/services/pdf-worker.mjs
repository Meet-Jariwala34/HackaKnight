import { parentPort, workerData } from 'node:worker_threads';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

let task;
try {
  task = getDocument({ data: new Uint8Array(workerData), isEvalSupported: false, useSystemFonts: false, disableFontFace: true, stopAtErrors: true, verbosity: 0 });
  const doc = await task.promise;
  if (doc.numPages > 15) throw new Error('PAGE_LIMIT');
  const parts = [];
  let size = 0;
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map(item => typeof item.str === 'string' ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('');
    size += text.length;
    if (size > 60000) throw new Error('TEXT_LIMIT');
    parts.push(text);
    page.cleanup();
  }
  const text = parts.join('\n').trim();
  if (text.replace(/\s/g, '').length < 40) throw new Error('NO_TEXT');
  parentPort.postMessage({ text });
} catch (error) {
  parentPort.postMessage({ error: ['PAGE_LIMIT','TEXT_LIMIT','NO_TEXT'].includes(error.message) ? error.message : 'INVALID_PDF' });
} finally {
  if (task) await task.destroy().catch(() => {});
}
