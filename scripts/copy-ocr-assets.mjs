// Self-host Tesseract worker, wasm core and German model so OCR needs no CDN (CSP stays 'self').
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
const out = 'public/ocr/';
mkdirSync(out, { recursive: true });
copyFileSync('node_modules/tesseract.js/dist/worker.min.js', out + 'worker.min.js');
for (const f of readdirSync('node_modules/tesseract.js-core')) if (/lstm\.wasm\.js$/.test(f)) copyFileSync('node_modules/tesseract.js-core/' + f, out + f);
copyFileSync('node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz', out + 'deu.traineddata.gz');
