import { parseLine } from './parse';
import type { Recipe } from './types';

const PROXIES = [(u: string) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`, (u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`];

const decode = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

function findRecipe(node: any): any {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) { const r = findRecipe(n); if (r) return r; } return; }
  const t = node['@type'];
  if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) return node;
  return findRecipe(node['@graph']) ?? findRecipe(node.mainEntity);
}

function steps(ins: any): string[] {
  if (!ins) return [];
  if (typeof ins === 'string') return decode(ins).split(/\n+|(?<=\.)\s+(?=[A-ZÄÖÜ])/).map((s) => s.trim()).filter(Boolean);
  if (Array.isArray(ins)) return ins.flatMap(steps);
  if (ins.itemListElement) return steps(ins.itemListElement);
  return ins.text ? [decode(ins.text)] : [];
}

/** Extract a schema.org Recipe from page HTML. Throws when none found. */
export function recipeFromHtml(html: string, url: string, aliases: Record<string, string> = {}): Omit<Recipe, 'id'> {
  let r: any;
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { r = findRecipe(JSON.parse(m[1].trim())); } catch { /* invalid JSON-LD block, try next */ }
    if (r) break;
  }
  if (!r) throw new Error('Auf dieser Seite wurde kein Rezept gefunden (kein schema.org/Recipe).');
  const y = Array.isArray(r.recipeYield) ? r.recipeYield[0] : r.recipeYield;
  const servings = parseInt(String(y ?? '')) || 4;
  const t = String(r.totalTime ?? r.cookTime ?? '').match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  return {
    title: decode(String(r.name ?? 'Rezept')),
    servings,
    minutes: t && (t[1] || t[2]) ? +(t[1] ?? 0) * 60 + +(t[2] ?? 0) : undefined,
    ingredients: (r.recipeIngredient ?? r.ingredients ?? []).map((l: string) => parseLine(decode(String(l)), aliases)),
    steps: steps(r.recipeInstructions),
    source: url,
  };
}

export async function importFromUrl(url: string, aliases: Record<string, string> = {}) {
  if (!/^https?:\/\//.test(url)) throw new Error('Bitte einen vollständigen Link (https://…) eingeben.');
  let lastErr: unknown;
  for (const p of PROXIES) {
    try {
      const res = await fetch(p(url));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return recipeFromHtml(await res.text(), url, aliases);
    } catch (e) { lastErr = e; if (e instanceof Error && e.message.startsWith('Auf dieser')) throw e; }
  }
  throw new Error(`Seite konnte nicht geladen werden (${lastErr instanceof Error ? lastErr.message : lastErr}).`);
}
