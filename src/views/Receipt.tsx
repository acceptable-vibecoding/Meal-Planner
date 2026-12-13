import { useState } from 'preact/hooks';
import type { Data } from '../app';
import { applyOps, patch } from '../firebase';
import { norm } from '../data/ingredients';
import { addMany } from '../lib/generate';
import { imageToText, pdfToText } from '../lib/ocr';
import { parseReceipt, type ReceiptLine } from '../lib/parse';
import { CatalogList, UNITS } from './shared';

type Row = ReceiptLine & { on: boolean; orig: string };

export function Receipt({ d, onClose }: { d: Data; onClose: () => void }) {
  const [text, setText] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  async function load(file: File) {
    setErr('');
    try {
      setBusy('Lese Quittung…');
      const t = file.type === 'application/pdf' ? await pdfToText(file) : await imageToText(file, (p) => setBusy(`Texterkennung ${Math.round(p * 100)} %`));
      setText(t);
      parse(t);
    } catch (e) { setErr(`Konnte die Datei nicht lesen: ${e instanceof Error ? e.message : e}`); }
    finally { setBusy(''); }
  }
  const parse = (t: string) => setRows(parseReceipt(t, d.aliases).map((l) => ({ ...l, on: l.matched, orig: l.raw.replace(/\s+\S+$/, '') })));
  const upd = (i: number, v: Partial<Row>) => setRows(rows!.map((r, j) => (j === i ? { ...r, ...v } : r)));

  async function save() {
    const on = rows!.filter((r) => r.on && r.qty > 0);
    await applyOps(d.col('pantry'), addMany(d.pantry, on));
    // remember manual corrections so the next receipt maps them automatically (norm() yields only [a-z0-9 ], safe as field path)
    const aliases = Object.fromEntries(on.filter((r) => r.name !== r.orig && !r.matched).map((r) => [`aliases.${norm(r.orig)}`, r.name]));
    if (Object.keys(aliases).length) await patch('households', d.hid, aliases);
    onClose();
  }

  return (
    <section class="card receipt">
      <div class="row"><h2 class="grow">Quittung importieren</h2><button class="icon" aria-label="Schliessen" onClick={onClose}>✕</button></div>
      <p class="muted">Foto der Quittung oder PDF (z.B. digitaler Kassenbon aus der Migros-App). Danach auswählen, was in den Vorrat soll.</p>
      <div class="row">
        <label class="button">Foto aufnehmen<input type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.currentTarget.files?.[0] && load(e.currentTarget.files[0])} /></label>
        <label class="button">Bild oder PDF wählen<input type="file" accept="image/*,application/pdf" hidden onChange={(e) => e.currentTarget.files?.[0] && load(e.currentTarget.files[0])} /></label>
      </div>
      {busy && <p role="status">{busy}</p>}
      {err && <p class="error">{err}</p>}
      <details open={!!text && !rows?.length}>
        <summary>Text (anpassen oder einfügen)</summary>
        <textarea rows={8} value={text} onInput={(e) => setText(e.currentTarget.value)} aria-label="Quittungstext" />
        <button onClick={() => parse(text)}>Erkennen</button>
      </details>
      {rows && (
        <>
          {!rows.length && <p class="muted">Keine Artikel erkannt. Text oben prüfen.</p>}
          <CatalogList />
          <ul class="list">
            {rows.map((r, i) => (
              <li key={i} class={r.matched ? '' : 'unmatched'}>
                <input type="checkbox" checked={r.on} aria-label={`${r.orig} übernehmen`} onChange={(e) => upd(i, { on: e.currentTarget.checked })} />
                <div class="grow">
                  <input list="catalog" value={r.name} aria-label="Zutat" onInput={(e) => upd(i, { name: e.currentTarget.value, on: true })} />
                  <small class="muted">{r.orig}</small>
                </div>
                <input class="qty" inputMode="decimal" value={r.qty} aria-label="Menge" onInput={(e) => upd(i, { qty: parseFloat(e.currentTarget.value.replace(',', '.')) || 0 })} />
                <select value={r.unit} aria-label="Einheit" onChange={(e) => upd(i, { unit: e.currentTarget.value as Row['unit'] })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
              </li>
            ))}
          </ul>
          <button class="primary" disabled={!rows.some((r) => r.on)} onClick={save}>{rows.filter((r) => r.on).length} Artikel in den Vorrat</button>
        </>
      )}
    </section>
  );
}
