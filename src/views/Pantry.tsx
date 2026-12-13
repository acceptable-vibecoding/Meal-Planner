import { useState } from 'preact/hooks';
import type { Data } from '../app';
import { applyOps, patch, remove } from '../firebase';
import { addOp } from '../lib/generate';
import type { PantryItem } from '../lib/types';
import { fmt } from '../lib/units';
import { Receipt } from './Receipt';
import { AddForm, groupBy } from './shared';

const step = (p: PantryItem) => (p.unit === 'Stk' ? 1 : p.qty >= 1000 ? 250 : p.qty >= 200 ? 100 : p.qty >= 50 ? 50 : 10);

export function Pantry({ d }: { d: Data }) {
  const [receipt, setReceipt] = useState(false);
  const [q, setQ] = useState('');
  const col = d.col('pantry');
  const setQty = (p: PantryItem, qty: number) => (qty <= 0 ? remove(col, p.id) : patch(col, p.id, { qty: +qty.toFixed(2) }));
  const items = d.pantry.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <AddForm onAdd={(name, qty, unit) => applyOps(col, [addOp(d.pantry, name, qty, unit)])} />
      <div class="row">
        <input type="search" placeholder="Im Vorrat suchen" aria-label="Im Vorrat suchen" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        <button onClick={() => setReceipt(true)}>Quittung scannen</button>
      </div>
      {receipt && <Receipt d={d} onClose={() => setReceipt(false)} />}
      {!d.pantry.length && <p class="muted">Noch nichts im Vorrat. Oben eine Zutat eingeben oder eine Quittung scannen.</p>}
      {groupBy(items).map(([cat, list]) => (
        <section key={cat} class="shelf">
          <h2>{cat}</h2>
          <ul class="list">
            {list.map((p) => (
              <li key={p.id}>
                <span class="grow">{p.name}</span>
                <button class="round" aria-label={`${p.name} weniger`} onClick={() => setQty(p, p.qty - step(p))}>−</button>
                <QtyEdit p={p} onSave={(n) => setQty(p, n)} />
                <button class="round" aria-label={`${p.name} mehr`} onClick={() => setQty(p, p.qty + step(p))}>+</button>
                <button class="icon" aria-label={`${p.name} entfernen`} onClick={() => remove(col, p.id)}>✕</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function QtyEdit({ p, onSave }: { p: PantryItem; onSave: (n: number) => void }) {
  const [edit, setEdit] = useState(false);
  if (!edit) return <button class="qty" aria-label={`Menge ${p.name} ändern`} onClick={() => setEdit(true)}>{fmt(p.qty, p.unit)}</button>;
  return (
    <input class="qty" autoFocus inputMode="decimal" defaultValue={String(p.qty)} aria-label={`Menge ${p.name} in ${p.unit}`}
      onBlur={(e) => { const n = parseFloat(e.currentTarget.value.replace(',', '.')); if (!isNaN(n)) onSave(n); setEdit(false); }}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
  );
}
