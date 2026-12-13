import { useState } from 'preact/hooks';
import { CATEGORIES, INGREDIENTS, lookup, type Unit } from '../data/ingredients';

export const UNITS: Unit[] = ['g', 'ml', 'Stk'];

export function CatalogList() {
  return <datalist id="catalog">{INGREDIENTS.filter((i) => !i.staple).map((i) => <option key={i.name} value={i.name} />)}</datalist>;
}

export function groupBy<T extends { category: string }>(items: T[]): [string, T[]][] {
  return CATEGORIES.map((c) => [c, items.filter((i) => i.category === c).sort((a: any, b: any) => a.name.localeCompare(b.name))] as [string, T[]]).filter(([, l]) => l.length);
}

/** Name + amount + unit row; unit follows the catalog when a known name is typed. */
export function AddForm({ onAdd, label = 'Hinzufügen' }: { onAdd: (name: string, qty: number, unit: Unit) => void; label?: string }) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState<Unit>('g');
  return (
    <form class="addform" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; onAdd(name.trim(), parseFloat(qty.replace(',', '.')) || (unit === 'Stk' ? 1 : 0), unit); setName(''); setQty(''); }}>
      <CatalogList />
      <input list="catalog" value={name} placeholder="Zutat, z.B. Rüebli" aria-label="Zutat"
        onInput={(e) => { const v = e.currentTarget.value; setName(v); const i = lookup(v); if (i) setUnit(i.unit); }} />
      <input inputMode="decimal" value={qty} placeholder="Menge" aria-label="Menge" onInput={(e) => setQty(e.currentTarget.value)} />
      <select value={unit} aria-label="Einheit" onChange={(e) => setUnit(e.currentTarget.value as Unit)}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
      <button class="primary">{label}</button>
    </form>
  );
}
