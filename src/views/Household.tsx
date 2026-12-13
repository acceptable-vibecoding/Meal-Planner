import { useState } from 'preact/hooks';
import type { Data } from '../app';
import { add, approve, leaveHousehold, logout, patch, remove, useCol } from '../firebase';
import type { Person } from '../lib/types';
import { CatalogList } from './shared';

export function HouseholdView({ d }: { d: Data }) {
  const requests = useCol<{ id: string; name: string }>(d.col('joinRequests'));
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  const invite = `${location.origin}${location.pathname}?join=${d.hid}`;
  async function share() {
    if (navigator.share) return navigator.share({ title: 'Menüplaner', text: `Tritt unserem Haushalt «${d.house.name}» bei:`, url: invite }).catch(() => {});
    await navigator.clipboard.writeText(invite); setCopied(true);
  }
  return (
    <>
      <CatalogList />
      <section class="card">
        <h2>Personen & Essgewohnheiten</h2>
        <p class="muted">No-Go = wird nie vorgeschlagen (Allergie, Diät; «vegetarisch» schliesst Fleisch & Fisch aus). Mag nicht = wird abgewertet.</p>
        {d.people.map((p) => <PersonCard key={p.id} p={p} col={d.col('people')} />)}
        <form class="row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) add(d.col('people'), { name: name.trim(), nogo: [], dislikes: [], eating: true }); setName(''); }}>
          <input class="grow" placeholder="Name" aria-label="Name der Person" value={name} onInput={(e) => setName(e.currentTarget.value)} />
          <button class="primary">Person hinzufügen</button>
        </form>
      </section>
      <section class="card">
        <h2>Geräte & Mitglieder</h2>
        <ul>{d.house.members.map((m) => <li key={m}>{d.house.names?.[m] ?? m}{m === d.uid ? ' (du)' : ''}</li>)}</ul>
        {requests.length > 0 && <h3>Anfragen</h3>}
        {requests.map((r) => (
          <div class="row" key={r.id}>
            <span class="grow">{r.name}</span>
            <button class="primary" onClick={() => approve(d.hid, r.id, r.name)}>Freigeben</button>
            <button onClick={() => remove(d.col('joinRequests'), r.id)}>Ablehnen</button>
          </div>
        ))}
        <p>Einladen: Link teilen, die Person meldet sich an und du gibst sie hier frei.</p>
        <input readOnly value={invite} aria-label="Einladungslink" onFocus={(e) => e.currentTarget.select()} />
        <button onClick={share}>{copied ? 'Link kopiert ✓' : '🔗 Einladungslink teilen'}</button>
      </section>
      <section class="card">
        <h2>Haushalt</h2>
        <label>Name<input defaultValue={d.house.name} onBlur={(e) => e.currentTarget.value.trim() && patch('households', d.hid, { name: e.currentTarget.value.trim() })} /></label>
        <div class="row">
          <button onClick={logout}>Abmelden</button>
          <button class="danger" onClick={() => confirm('Diesen Haushalt auf diesem Konto verlassen?') && leaveHousehold(d.uid)}>Haushalt wechseln</button>
        </div>
      </section>
    </>
  );
}

function PersonCard({ p, col }: { p: Person; col: string }) {
  return (
    <div class="person">
      <div class="row"><b class="grow">{p.name}</b><button class="icon" aria-label={`${p.name} löschen`} onClick={() => confirm(`${p.name} löschen?`) && remove(col, p.id)}>✕</button></div>
      <Tags label="No-Go" kind="nogo" values={p.nogo} onChange={(v) => patch(col, p.id, { nogo: v })} />
      <Tags label="Mag nicht" kind="dislike" values={p.dislikes} onChange={(v) => patch(col, p.id, { dislikes: v })} />
    </div>
  );
}

function Tags({ label, kind, values, onChange }: { label: string; kind: string; values: string[]; onChange: (v: string[]) => void }) {
  const [v, setV] = useState('');
  return (
    <div class="tags">
      <span class="muted">{label}:</span>
      {values.map((t) => <button key={t} class={`chip ${kind}`} aria-label={`${t} entfernen`} onClick={() => onChange(values.filter((x) => x !== t))}>{t} ✕</button>)}
      <form onSubmit={(e) => { e.preventDefault(); const t = v.trim(); if (t && !values.includes(t)) onChange([...values, t]); setV(''); }}>
        <input list="catalog" class="small" placeholder="+ hinzufügen" aria-label={`${label} hinzufügen`} value={v} onInput={(e) => setV(e.currentTarget.value)} />
      </form>
    </div>
  );
}
