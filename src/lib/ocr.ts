/** Photo -> text with Tesseract (runs on the device; worker, wasm and German model are self-hosted under ocr/). */
export async function imageToText(file: Blob, onProgress: (p: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const base = new URL('ocr/', document.baseURI).href;
  const worker = await createWorker('deu', 1, {
    workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false,
    logger: (m) => m.status === 'recognizing text' && onProgress(m.progress),
  });
  try { return (await worker.recognize(file)).data.text; } finally { await worker.terminate(); }
}

/** Digital receipt PDF -> text lines (items sorted top-to-bottom, left-to-right). */
export async function pdfToText(file: Blob): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const it of (await (await pdf.getPage(p)).getTextContent()).items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3);
      (rows.get(y) ?? rows.set(y, []).get(y)!).push({ x: it.transform[4], s: it.str });
    }
    for (const y of [...rows.keys()].sort((a, b) => b - a)) lines.push(rows.get(y)!.sort((a, b) => a.x - b.x).map((r) => r.s).join(' '));
  }
  return lines.join('\n');
}
