import { useState } from 'preact/hooks';
import type { Data } from '../app';
import { add, put, remove } from '../firebase';
import { parseLine } from '../lib/parse';
import { importFromUrl } from '../lib/recipeImport';
import type { Recipe } from '../lib/types';
import { fmt } from '../lib/units';

export function RecipeDetail({ r, factor = 1 }: { r: Recipe; factor?: number }) {
  return (
    <div class="detail">
      <h4>Zutaten{factor !== 1 ? ` (×${+factor.toFixed(2)})` : ` für ${r.servings}`}</h4>
      <ul>{r.ingredients.map((i, k) => <li key={k}>{i.qty ? `${fmt(i.qty * factor, i.unit)} ` : ''}{i.name}{i.raw && !i.raw.toLowerCase().includes(i.name.toLowerCase().slice(0, 4)) ? <small class="muted"> ({i.raw})</small> : null}</li>)}</ul>
      <h4>Zubereitung</h4>
      <ol>{r.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
      {r.source && <p><a href={r.source} target="_blank" rel="noopener noreferrer">Originalrezept ↗</a></p>}
    </div>
  );
}

const empty = { title: '', servings: 4, minutes: 30, lines: '', steps: '', source: '' };

export function Recipes({ d }: { d: Data }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<(typeof empty & { id?: string }) | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const col = d.col('recipes');

  async function importLink() {
    setErr(''); setBusy(true);
    try {
      const r = await importFromUrl(url.trim(), d.aliases);
      setForm({ title: r.title, servings: r.servings, minutes: r.minutes ?? 30, lines: r.ingredients.map((i) => i.raw).join('\n'), steps: r.steps.join('\n'), source: r.source ?? '' });
      setUrl('');
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }
  async function save() {
    const f = form!;
    const r: Omit<Recipe, 'id'> = {
      title: f.title.trim() || 'Rezept', servings: +f.servings || 4, minutes: +f.minutes || 0,
      ingredients: f.lines.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => parseLine(l, d.aliases)),
      steps: f.steps.split('\n').map((l) => l.trim()).filter(Boolean),
      ...(f.source ? { source: f.source } : {}),
    };
    await (f.id ? put(col, f.id, r) : add(col, r));
    setForm(null);
  }
  const edit = (r: Recipe) => setForm({ id: r.builtin ? undefined : r.id, title: r.title, servings: r.servings, minutes: r.minutes ?? 30, lines: r.ingredients.map((i) => i.raw).join('\n'), steps: r.steps.join('\n'), source: r.source ?? '' });
  const set = (k: keyof typeof empty) => (e: any) => setForm({ ...form!, [k]: e.currentTarget.value });
  const list = d.recipes.filter((r) => r.title.toLowerCase().includes(q.toLowerCase()) || r.ingredients.some((i) => i.name.toLowerCase().includes(q.toLowerCase())));

  if (form) return (
    <section class="card form">
      <h2>{form.id ? 'Rezept bearbeiten' : 'Neues Rezept'}</h2>
      <label>Titel<input value={form.title} onInput={set('title')} /></label>
      <div class="row">
        <label>Portionen<input type="number" min={1} value={form.servings} onInput={set('servings')} /></label>
        <label>Minuten<input type="number" min={0} value={form.minutes} onInput={set('minutes')} /></label>
      </div>
      <label>Zutaten (eine pro Zeile, z.B. «200 g Mehl»)<textarea rows={8} value={form.lines} onInput={set('lines')} /></label>
      <label>Zubereitung (ein Schritt pro Zeile)<textarea rows={6} value={form.steps} onInput={set('steps')} /></label>
      <label>Quelle (Link, optional)<input type="url" value={form.source} onInput={set('source')} /></label>
      <div class="row"><button onClick={() => setForm(null)}>Abbrechen</button><button class="primary" onClick={save}>Speichern</button></div>
    </section>
  );

  return (
    <>
      <section class="card">
        <h2>Rezept hinzufügen</h2>
        <div class="row">
          <input type="url" class="grow" placeholder="Link zu einem Rezept (Migusto, Fooby, Betty Bossi …)" aria-label="Rezept-Link" value={url} onInput={(e) => setUrl(e.currentTarget.value)} />
          <button class="primary" disabled={!url || busy} onClick={importLink}>{busy ? 'Lade…' : 'Importieren'}</button>
        </div>
        <button class="link" onClick={() => setForm({ ...empty })}>…oder von Hand erfassen</button>
        {err && <p class="error">{err}</p>}
      </section>
      <input type="search" placeholder="Rezepte oder Zutat suchen" aria-label="Rezepte suchen" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
      <ul class="cards">
        {list.map((r) => (
          <li key={r.id} class="card">
            <button class="rowbtn" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
              <span class="grow">{r.title}</span>
              <small class="muted">{r.builtin ? 'Grundsammlung' : 'Eigenes'}{r.minutes ? ` · ${r.minutes} Min.` : ''}</small>
            </button>
            {open === r.id && (
              <>
                <RecipeDetail r={r} />
                <div class="row">
                  <button onClick={() => edit(r)}>{r.builtin ? 'Als Kopie bearbeiten' : 'Bearbeiten'}</button>
                  {!r.builtin && <button class="danger" onClick={() => confirm(`«${r.title}» löschen?`) && remove(col, r.id)}>Löschen</button>}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
