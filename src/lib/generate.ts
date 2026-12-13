import { INGREDIENTS, lookup, norm, type Unit } from '../data/ingredients';
import { convert } from './units';
import type { PantryItem, Person, Promo, Recipe } from './types';

const info = new Map(INGREDIENTS.map((i) => [i.name, i]));
const EPS = 0.05; // 5% shortfall tolerance

/** Total amount of `name` in pantry, expressed in `unit`. */
export function have(pantry: PantryItem[], name: string, unit: Unit): number {
  const pg = info.get(name)?.pieceGrams;
  return pantry.filter((p) => p.name === name).reduce((s, p) => s + (convert(p.qty, p.unit, unit, pg) ?? 0), 0);
}

/** Does free-text rule (e.g. "Pilze", "Nüsse", "vegetarisch") hit this ingredient? */
export function hits(rule: string, ingredient: string, raw = ''): boolean {
  const r = norm(rule);
  if (!r) return false;
  const cat = info.get(ingredient)?.category;
  if (r === 'vegetarisch') return cat === 'Fleisch & Fisch';
  if (r === 'fleisch') return cat === 'Fleisch & Fisch' && !/fisch|lachs|thunfisch|crevetten/.test(norm(ingredient));
  if (r === 'fisch') return /fisch|lachs|thunfisch|crevetten/.test(norm(ingredient));
  const canon = lookup(rule)?.name;
  return canon === ingredient || ` ${norm(ingredient)} ${norm(raw)} `.includes(` ${r}`);
}

export interface Missing { name: string; qty: number; unit: Unit; promo?: string }
export interface Suggestion { recipe: Recipe; factor: number; coverage: number; missing: Missing[]; dislikes: string[]; score: number }

// Snacks and ready-made products carry ingredient words ("Chips Paprika") but aren't the ingredient.
const NOT_INGREDIENT = /\b(chips|snacks?|drinks?|riegel|glace|guetzli|biscuits?|bonbons?|pizza|fertiggericht|apero)\b/i;

/** Catalog ingredient a shop promotion stands for, if any. */
export const promoIngredient = (product: string) => (NOT_INGREDIENT.test(product) ? undefined : lookup(product));

export function promoFor(name: string, promos: Promo[]): string | undefined {
  return promos.find((p) => promoIngredient(p.name)?.name === name)?.info;
}

export function suggest(recipes: Recipe[], pantry: PantryItem[], eaters: Person[], promos: Promo[], servings = Math.max(eaters.length, 1)): Suggestion[] {
  const out: Suggestion[] = [];
  for (const recipe of recipes) {
    if (eaters.some((p) => p.nogo.some((n) => recipe.ingredients.some((i) => hits(n, i.name, i.raw))))) continue;
    const factor = servings / (recipe.servings || servings);
    let cov = 0, counted = 0;
    const missing: Missing[] = [];
    for (const i of recipe.ingredients) {
      if (info.get(i.name)?.staple) continue; // salt, water...: neither helps nor hurts
      counted++;
      const need = i.qty * factor;
      const got = have(pantry, i.name, i.unit);
      if (!need) { if (got > 0) cov += 1; else missing.push({ name: i.name, qty: 0, unit: i.unit, promo: promoFor(i.name, promos) }); continue; }
      cov += Math.min(1, got / need);
      if (got < need * (1 - EPS)) missing.push({ name: i.name, qty: i.unit === 'Stk' ? Math.ceil(need - got) : +(need - got).toFixed(1), unit: i.unit, promo: promoFor(i.name, promos) });
    }
    const coverage = counted ? cov / counted : 1;
    const dislikes = [...new Set(eaters.flatMap((p) => p.dislikes.filter((d) => recipe.ingredients.some((i) => hits(d, i.name, i.raw))).map((d) => `${p.name}: ${d}`)))];
    const promoCount = missing.filter((m) => m.promo).length;
    const score = coverage * 100 - missing.length * 8 + promoCount * 4 - dislikes.length * 15;
    out.push({ recipe, factor, coverage, missing, dislikes, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

export type Op = { type: 'set'; id: string; qty: number } | { type: 'delete'; id: string } | { type: 'add'; item: Omit<PantryItem, 'id'> };

/** Pantry operations to subtract a cooked recipe. */
export function consume(pantry: PantryItem[], recipe: Recipe, factor: number): Op[] {
  const ops: Op[] = [];
  for (const i of recipe.ingredients) {
    if (info.get(i.name)?.staple || !i.qty) continue;
    let left = i.qty * factor;
    const pg = info.get(i.name)?.pieceGrams;
    for (const p of pantry.filter((p) => p.name === i.name)) {
      if (left <= 0) break;
      const avail = convert(p.qty, p.unit, i.unit, pg);
      if (avail == null) continue;
      if (avail <= left + 1e-9) { ops.push({ type: 'delete', id: p.id }); left -= avail; }
      else { ops.push({ type: 'set', id: p.id, qty: +(convert(avail - left, i.unit, p.unit, pg)!).toFixed(2) }); left = 0; }
    }
  }
  return ops;
}

/** Pantry operation to add an amount, merging into an existing item when units are compatible. */
export function addOp(pantry: PantryItem[], name: string, qty: number, unit: Unit): Op {
  const ing = lookup(name) ?? info.get(name);
  const canon = ing?.name ?? name.trim();
  const pg = ing?.pieceGrams;
  for (const p of pantry.filter((p) => p.name === canon)) {
    const c = convert(qty, unit, p.unit, pg);
    if (c != null) return { type: 'set', id: p.id, qty: +(p.qty + c).toFixed(2) };
  }
  return { type: 'add', item: { name: canon, category: ing?.category ?? 'Sonstiges', qty, unit } };
}

/** Ops to add several items at once; repeated names merge into one write. */
export function addMany(pantry: PantryItem[], items: { name: string; qty: number; unit: Unit }[]): Op[] {
  const work = pantry.map((p) => ({ ...p }));
  const touched = new Set<string>();
  items.forEach((it, n) => {
    const op = addOp(work, it.name, it.qty, it.unit);
    if (op.type === 'set') { work.find((p) => p.id === op.id)!.qty = op.qty; touched.add(op.id); }
    else if (op.type === 'add') work.push({ ...op.item, id: `+${n}` });
  });
  return work.flatMap((p): Op[] => {
    const { id, ...item } = p;
    return id.startsWith('+') ? [{ type: 'add', item }] : touched.has(id) ? [{ type: 'set', id, qty: p.qty }] : [];
  });
}

const promoCount = (s: Suggestion) => s.missing.filter((m) => m.promo).length;
const disliked = (s: Suggestion) => (s.dislikes.length ? 1 : 0);

/**
 * Two lists for the Kochen tab, both already free of no-gos (see suggest):
 * ready = most of the ingredients at home; deals = missing ingredients are on Migros Aktion.
 * Anything someone dislikes goes last. A recipe appears in only one list.
 */
export function sections(list: Suggestion[], n = 8): { ready: Suggestion[]; deals: Suggestion[] } {
  const ready = [...list].sort((a, b) => disliked(a) - disliked(b) || b.coverage - a.coverage || a.missing.length - b.missing.length).slice(0, n);
  const taken = new Set(ready.map((s) => s.recipe.id));
  const deals = list
    .filter((s) => promoCount(s) > 0 && !taken.has(s.recipe.id))
    .sort((a, b) => disliked(a) - disliked(b) || promoCount(b) - promoCount(a) || b.coverage - a.coverage)
    .slice(0, n);
  return { ready, deals };
}
