const { Worker } = require('node:worker_threads');
const path = require('node:path');
let active = 0;
const messages = { PAGE_LIMIT: 'PDF must contain 15 pages or fewer.', TEXT_LIMIT: 'PDF contains too much text.', NO_TEXT: 'No readable resume text found. Export a text-based PDF; scanned images are not supported.', INVALID_PDF: 'Unable to read this PDF. It may be encrypted or damaged.' };
function err(message, status) { return Object.assign(new Error(message), { status }); }
async function extractPdf(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.subarray(0, 5).toString() !== '%PDF-') throw err('Invalid PDF file.', 415);
  if (buffer.length > 5 * 1024 * 1024) throw err('PDF exceeds 5 MB.', 413);
  if (active >= 2) throw err('Resume analyzer is busy. Please retry shortly.', 429);
  active++;
  let worker, timer;
  try {
    worker = new Worker(path.join(__dirname, 'pdf-worker.mjs'), { workerData: Uint8Array.from(buffer), resourceLimits: { maxOldGenerationSizeMb: 96, maxYoungGenerationSizeMb: 24 } });
    return await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(err('PDF extraction timed out. Try a smaller PDF.', 422)), 12000);
      worker.once('message', result => result.error ? reject(err(messages[result.error] || messages.INVALID_PDF, 422)) : resolve(result.text));
      worker.once('error', () => reject(err(messages.INVALID_PDF, 422)));
      worker.once('exit', code => { if (code !== 0) reject(err(messages.INVALID_PDF, 422)); });
    });
  } finally {
    clearTimeout(timer);
    try { if (worker) await worker.terminate(); } finally { active--; }
  }
}
module.exports = { extractPdf };
