import type { Unit } from '../data/ingredients';

// Factor to base unit (g, ml, Stk)
const UNITS: Record<string, [Unit, number]> = {
  g: ['g', 1], gr: ['g', 1], gramm: ['g', 1], kg: ['g', 1000], mg: ['g', 0.001],
  ml: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100], l: ['ml', 1000], liter: ['ml', 1000],
  el: ['ml', 15], essloffel: ['ml', 15], tl: ['ml', 5], teeloffel: ['ml', 5], tasse: ['ml', 200], becher: ['ml', 180],
  prise: ['g', 0.5], prisen: ['g', 0.5], msp: ['g', 0.5], bund: ['g', 30], zehe: ['Stk', 1], zehen: ['Stk', 1], dose: ['Stk', 1], dosen: ['Stk', 1],
  stk: ['Stk', 1], st: ['Stk', 1], stuck: ['Stk', 1], pack: ['Stk', 1], packung: ['Stk', 1], beutel: ['Stk', 1], scheibe: ['g', 30], scheiben: ['g', 30],
  zweig: ['g', 2], zweige: ['g', 2], handvoll: ['g', 30], blatt: ['Stk', 1], blatter: ['Stk', 1],
};

export const unitKey = (u: string) => u.toLowerCase().normalize('NFD').replace(/[̀-ͯ.]/g, '');
export const isUnit = (u: string) => unitKey(u) in UNITS;

/** Convert qty+unit to base unit. */
export function toBase(qty: number, unit: string): { qty: number; unit: Unit } {
  const u = UNITS[unitKey(unit)];
  return u ? { qty: qty * u[1], unit: u[0] } : { qty, unit: 'Stk' };
}

/** Convert an amount into the target base unit. Returns null when impossible. */
export function convert(qty: number, from: Unit, to: Unit, pieceGrams?: number): number | null {
  if (from === to) return qty;
  // shortcut: treats 1 ml as 1 g (water density); fine for cooking, wrong for oil/flour by ~10-40%
  const mass = (q: number, u: Unit) => (u === 'Stk' ? (pieceGrams ? q * pieceGrams : null) : q);
  const m = mass(qty, from);
  if (m == null) return null;
  if (to === 'Stk') return pieceGrams ? m / pieceGrams : null;
  return m;
}

export function fmt(qty: number, unit: Unit): string {
  if (unit === 'g' && qty >= 1000) return `${+(qty / 1000).toFixed(2)} kg`;
  if (unit === 'ml' && qty >= 1000) return `${+(qty / 1000).toFixed(2)} l`;
  return `${+qty.toFixed(qty < 10 ? 1 : 0)} ${unit}`;
}
