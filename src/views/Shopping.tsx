import type { Data } from '../app';
import { lookup } from '../data/ingredients';
import { add, applyOps, patch, remove } from '../firebase';
import { useState } from 'preact/hooks';
import { arrayRemove } from 'firebase/firestore';
import type { Promo } from '../lib/types';
import { addMany, promoFor, promoIngredient } from '../lib/generate';
import { fmt } from '../lib/units';
import { AddForm, CatalogList, groupBy } from './shared';

export function Shopping({ d }: { d: Data }) {
  const col = d.col('shopping');
  const done = d.shopping.filter((s) => s.done);
  async function toPantry() {
    await applyOps(d.col('pantry'), addMany(d.pantry, done.filter((s) => s.qty > 0)));
    await applyOps(col, done.map((s) => ({ type: 'delete', id: s.id })));
  }
  return (
    <>
      <AddForm label="Auf Liste" onAdd={(name, qty, unit) => {
        const i = lookup(name, d.aliases); const n = i?.name ?? name; const promo = promoFor(n, d.promos);
        return add(col, { name: n, qty, unit, category: i?.category ?? 'Sonstiges', done: false, ...(promo ? { promo } : {}) });
      }} />
      {!d.shopping.length && <p class="muted">Einkaufsliste ist leer. Unter <b>Kochen</b> fehlende Zutaten hinzufügen.</p>}
      {d.shopping.length > 0 && <div class="zettel">{groupBy(d.shopping).map(([cat, list]) => (
        <section key={cat}>
          <h2>{cat}</h2>
          <ul class="list">
            {list.map((s) => (
              <li key={s.id} class={s.done ? 'done' : ''}>
                <label class="grow check">
                  <input type="checkbox" checked={s.done} onChange={() => patch(col, s.id, { done: !s.done })} />
                  <span>{s.name}{s.qty ? <small class="muted"> {fmt(s.qty, s.unit)}</small> : null}</span>
                  {s.promo && <span class="badge promo">Aktion {s.promo}</span>}
                </label>
                <button class="icon" aria-label={`${s.name} entfernen`} onClick={() => remove(col, s.id)}>✕</button>
              </li>
            ))}
          </ul>
        </section>
      ))}</div>}
      {done.length > 0 && (
        <div class="row sticky">
          <button class="primary grow" onClick={toPantry}>{done.length} gekaufte in den Vorrat</button>
          <button onClick={() => applyOps(col, done.map((s) => ({ type: 'delete', id: s.id })))}>Nur löschen</button>
        </div>
      )}
      <CatalogList />
      <Promos d={d} />
    </>
  );
}

const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

/** Aktionen der Woche, von Hand aus Prospekt/App erfasst; gelten 7 Tage und beeinflussen Vorschläge. */
function Promos({ d }: { d: Data }) {
  const [name, setName] = useState('');
  const [info, setInfo] = useState('');
  const all = d.house.promos ?? [];
  const [open, setOpen] = useState(false);
  // only Migros products that map to an ingredient we cook with
  const found = d.autoPromos.flatMap((p) => { const i = promoIngredient(p.name); return i && !i.staple ? [{ ...p, ing: i.name }] : []; }).sort((a, b) => a.ing.localeCompare(b.ing));
  return (
    <details class="card" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Migros-Aktionen ({found.length + d.manualPromos.length})</summary>
      <p class="muted">Rezepte mit Zutaten in Aktion werden unter <b>Kochen</b> bevorzugt.</p>
      {d.promosUpdated
        ? <h3>Automatisch gefunden, Stand {new Date(d.promosUpdated).toLocaleDateString('de-CH', { day: 'numeric', month: 'long' })}</h3>
        : <p class="muted">Die automatische Suche hat noch keine Aktionen geliefert.</p>}
      {found.length > 0 && (
        <ul class="list">
          {found.map((p) => (
            <li key={p.name}>
              <span class="grow">{p.ing}<br /><small class="muted">{p.name}</small></span>
              <span class="badge promo">{p.info}</span>
            </li>
          ))}
        </ul>
      )}
      <h3>Selbst eingetragen</h3>
      <p class="muted">Für Aktionen, die oben fehlen. Einträge verfallen nach 7 Tagen.</p>
      <ul class="list">
        {d.manualPromos.map((p) => (
          <li key={p.name + p.until}>
            <span class="grow">{p.name} <span class="badge promo">{p.info}</span></span>
            <small class="muted">bis {p.until?.slice(5).split('-').reverse().join('.')}</small>
            <button class="icon" aria-label={`Aktion ${p.name} entfernen`} onClick={() => patch('households', d.hid, { promos: arrayRemove(p) })}>✕</button>
          </li>
        ))}
      </ul>
      <form class="row" onSubmit={(e) => {
        e.preventDefault();
        const n = lookup(name, d.aliases)?.name ?? name.trim();
        if (!n) return;
        const today = new Date().toISOString().slice(0, 10);
        // drop expired entries while adding, so the list never grows unbounded
        const p: Promo = { name: n, info: info.trim() || 'Aktion', until: inDays(7) };
        patch('households', d.hid, { promos: [...all.filter((x) => (!x.until || x.until >= today) && x.name !== n), p] });
        setName(''); setInfo('');
      }}>
        <input class="grow" list="catalog" placeholder="Zutat, z.B. Hackfleisch" aria-label="Aktion: Zutat" value={name} onInput={(e) => setName(e.currentTarget.value)} />
        <input class="qty" placeholder="-30%" aria-label="Rabatt" value={info} onInput={(e) => setInfo(e.currentTarget.value)} />
        <button>Eintragen</button>
      </form>
    </details>
  );
}
