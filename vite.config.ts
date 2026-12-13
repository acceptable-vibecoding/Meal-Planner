import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

const csp = (mode: string): Plugin => ({
  name: 'csp', apply: 'build',
  transformIndexHtml: (html) => html.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${CSP.join('; ').replace("connect-src 'self'", mode === 'emu' ? "connect-src 'self' http://127.0.0.1:8080 http://127.0.0.1:9099 ws://127.0.0.1:8080" : "connect-src 'self'")}" />`),
});

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' https://apis.google.com",
  "connect-src 'self' https://*.googleapis.com https://apis.google.com https://corsproxy.io https://api.allorigins.win",
  'frame-src https://meal-planner-e3897.firebaseapp.com https://accounts.google.com',
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "style-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
];

// CSP only in builds; the dev server needs inline HMR scripts.
// no data: URIs (fonts), so the CSP can stay 'self'
export default defineConfig(({ mode }) => ({ base: './', build: { assetsInlineLimit: 0 }, plugins: [preact(), csp(mode)] }));
