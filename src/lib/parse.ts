import { lookup, type Unit } from '../data/ingredients';
import { convert, isUnit, toBase, unitKey } from './units';
import type { RecipeIngredient } from './types';

const FRAC: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

/** "200 g Mehl", "1½ EL Öl", "2-3 Rüebli, gehackt", "Salz" -> amount in the catalog's base unit. */
export function parseLine(line: string, aliases: Record<string, string> = {}): RecipeIngredient {
  const raw = line.trim().replace(/\s+/g, ' ');
  let s = raw.replace(/(\d)([a-zA-ZäöüÄÖÜ])/g, '$1 $2');
  let qty = 0;
  const m = s.match(/^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔⅛]|\d+\/\d+)?(?:\s*(?:-|–|bis)\s*[\d.,½¼¾]+)?\s*/);
  if (m && (m[1] || m[2])) {
    qty = m[1] ? parseFloat(m[1].replace(',', '.')) : 0;
    if (m[2]) qty += FRAC[m[2]] ?? (([a, b]) => a / b)(m[2].split('/').map(Number));
    s = s.slice(m[0].length);
  }
  let unit = '';
  const [first, ...rest] = s.split(' ');
  if (first && isUnit(first) && rest.length) { unit = first; s = rest.join(' '); }
  let name = s.split(/[,(]/)[0].replace(/^(von|vom|der|die|das)\s+/i, '').trim();
  const ing = lookup(name, aliases);
  if (ing) name = ing.name;
  if (!qty) return { name, qty: 0, unit: ing?.unit ?? 'g', raw };
  const base = unit ? toBase(qty, unit) : { qty, unit: 'Stk' as Unit };
  // "2 Zehen Knoblauch" -> 2 Stk -> 10 g via pieceGrams
  const target: Unit = ing?.unit ?? base.unit;
  const c = convert(base.qty, base.unit, target, ing?.pieceGrams);
  return c == null ? { name, qty: base.qty, unit: base.unit, raw } : { name, qty: +c.toFixed(2), unit: target, raw };
}

export interface ReceiptLine { raw: string; name: string; matched: boolean; qty: number; unit: Unit; category?: string }

const SKIP = /\b(total|summe|zwischensumme|bar|karte|mwst|cumulus|rabatt|zahlung|ruckgeld|rückgeld|twint|visa|mastercard|maestro|debit|chf|wechselgeld|punkte|bon|gutschein|depot)\b/i;

/** Text of a (Migros) receipt -> candidate pantry additions. Only lines ending in a price are items. */
export function parseReceipt(text: string, aliases: Record<string, string> = {}): ReceiptLine[] {
  const out: ReceiptLine[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/\s+/g, ' ');
    // standalone "2 x 1.95" belongs to the item above it
    const solo = line.match(/^(\d+(?:[.,]\d+)?)\s*[xX]\s*\d+[.,]\d{2}$/);
    if (solo) { const prev = out[out.length - 1]; if (prev) prev.qty = +(prev.qty * parseFloat(solo[1].replace(',', '.'))).toFixed(1); continue; }
    const pm = line.match(/^(.*?[A-Za-zÄÖÜäöü].*?)\s+(-?\d+[.,]\d{2})(?:\s+[A-Z0-9*])?$/);
    if (!pm || pm[2].startsWith('-') || SKIP.test(pm[1])) continue;
    let name = pm[1];
    let count = 1;
    const cm = name.match(/\s(\d+(?:[.,]\d+)?)\s*[xX]\s*\d+[.,]\d{2}$/) ?? name.match(/^(\d+)\s*[xX]\s+/);
    if (cm) { count = parseFloat(cm[1].replace(',', '.')); name = name.replace(cm[0], ' ').trim(); }
    let size: { qty: number; unit: Unit } | null = null;
    const sm = name.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|dl|cl|ml|st|stk)\b\.?/i);
    if (sm) { size = toBase(parseFloat(sm[1].replace(',', '.')), unitKey(sm[2])); name = name.replace(sm[0], ' '); }
    name = name.replace(/\s+/g, ' ').trim();
    const ing = lookup(name, aliases);
    let qty = 0, unit: Unit = ing?.unit ?? size?.unit ?? 'Stk';
    if (size) {
      const c = convert(size.qty * count, size.unit, unit, ing?.pieceGrams);
      if (c != null) qty = c; else { qty = size.qty * count; unit = size.unit; }
    } else if (ing?.unit === 'Stk' || !ing) { qty = count; unit = 'Stk'; }
    else if (ing.pieceGrams) qty = count * ing.pieceGrams;
    out.push({ raw: line, name: ing?.name ?? name, matched: !!ing, qty: +qty.toFixed(1), unit, category: ing?.category });
  }
  return out;
}
