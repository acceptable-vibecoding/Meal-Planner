import { useMemo, useState } from 'preact/hooks';
import type { Data } from '../app';
import { lookup } from '../data/ingredients';
import { add, applyOps, patch } from '../firebase';
import { consume, sections, suggest, type Suggestion } from '../lib/generate';
import { fmt } from '../lib/units';
import { RecipeDetail } from './Recipes';

export function Cook({ d }: { d: Data }) {
  const eaters = d.people.filter((p) => p.eating !== false);
  const [servings, setServings] = useState<number | null>(null);
  const [noShop, setNoShop] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const n = servings ?? Math.max(eaters.length, 2);
  const list = useMemo(() => suggest(d.recipes, d.pantry, eaters, d.promos, n), [d.recipes, d.pantry, d.people, d.promos, n]);
  const { ready, deals } = useMemo(() => sections(noShop ? list.filter((s) => !s.missing.length) : list), [list, noShop]);

  async function toShopping(s: Suggestion) {
    for (const m of s.missing) {
      const existing = d.shopping.find((x) => x.name === m.name && x.unit === m.unit && !x.done);
      if (existing) await patch(d.col('shopping'), existing.id, { qty: +(existing.qty + m.qty).toFixed(1) });
      else await add(d.col('shopping'), { name: m.name, qty: m.qty, unit: m.unit, category: lookup(m.name)?.category ?? 'Sonstiges', done: false, ...(m.promo ? { promo: m.promo } : {}) });
    }
    setMsg(`${s.missing.length} Zutaten auf die Einkaufsliste gesetzt.`);
  }
  async function cooked(s: Suggestion) {
    if (!confirm(`«${s.recipe.title}» gekocht? Die Zutaten werden vom Vorrat abgezogen.`)) return;
    await applyOps(d.col('pantry'), consume(d.pantry, s.recipe, s.factor));
    setMsg(`Vorrat aktualisiert. En Guete!`);
  }

  const dish = (s: Suggestion) => (
          <li key={s.recipe.id} class="dish">
            <div class="row">
              <h3 class="grow">{s.recipe.title}</h3>
              {s.recipe.minutes ? <small class="muted">{s.recipe.minutes} Min.</small> : null}
            </div>
            <div class="fill" role="img" aria-label={`${Math.round(s.coverage * 100)} Prozent der Zutaten vorrätig`}>
              <i class={s.missing.length ? '' : 'full'} style={{ width: `${Math.max(4, s.coverage * 100)}%` }} />
            </div>
            <small class="muted">{s.missing.length ? `${Math.round(s.coverage * 100)} % vorrätig` : 'Alles im Vorrat'}</small>
            {s.dislikes.length > 0 && <p class="warn">Mag nicht: {s.dislikes.join(', ')}</p>}
            {s.missing.length > 0 && (
              <ul class="needs" aria-label="Fehlt">{s.missing.map((m) => (
                <li key={m.name} class={m.promo ? 'promo' : ''}>{m.name}{m.qty ? ` ${fmt(m.qty, m.unit)}` : ''}{m.promo && <b> Aktion {m.promo}</b>}</li>
              ))}</ul>
            )}
            <div class="row">
              <button class="link" aria-expanded={open === s.recipe.id} onClick={() => setOpen(open === s.recipe.id ? null : s.recipe.id)}>{open === s.recipe.id ? 'Rezept zuklappen' : 'Rezept zeigen'}</button>
              {s.missing.length > 0 && <button onClick={() => toShopping(s)}>Auf die Liste</button>}
              <button class="primary" onClick={() => cooked(s)}>Gekocht</button>
            </div>
            {open === s.recipe.id && <RecipeDetail r={s.recipe} factor={s.factor} />}
          </li>
  );

  return (
    <>
      <section class="card">
        <h2>Wer isst mit?</h2>
        {!d.people.length && <p class="muted">Personen mit No-Gos und Vorlieben unter <b>Haushalt</b> erfassen.</p>}
        <div class="chips">
          {d.people.map((p) => (
            <button key={p.id} class="chip" aria-pressed={p.eating !== false} onClick={() => patch(d.col('people'), p.id, { eating: p.eating === false })}>{p.name}</button>
          ))}
        </div>
        <div class="row">
          <label>Portionen <input class="qty" type="number" min={1} value={n} onInput={(e) => setServings(+e.currentTarget.value || 1)} /></label>
          <label><input type="checkbox" checked={noShop} onChange={(e) => setNoShop(e.currentTarget.checked)} /> Nur ohne Einkauf</label>
        </div>
      </section>
      {msg && <p role="status" class="ok">{msg}</p>}
      <section>
        <h2>Mit dem, was da ist</h2>
        {!ready.length && <p class="muted">Keine passenden Rezepte. Vorrat ergänzen oder «Nur ohne Einkauf» ausschalten.</p>}
        <ul class="dishes">{ready.map(dish)}</ul>
      </section>
      {!noShop && (
        <section>
          <h2>Günstig dank Migros-Aktionen</h2>
          {deals.length
            ? <ul class="dishes">{deals.map(dish)}</ul>
            : <p class="muted">Gerade keine passenden Aktionen. Aktionen lassen sich unter <b>Einkauf</b> eintragen.</p>}
        </section>
      )}
    </>
  );
}
