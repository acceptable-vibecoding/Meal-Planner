import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { BUILTIN } from './data/recipes';
import { auth, createHousehold, deErr, loginEmail, loginGoogle, logout, register, requestJoin, resetPassword, useCol, useDoc, type Household } from './firebase';
import type { PantryItem, Person, Promo, Recipe, ShoppingItem } from './lib/types';
import { Cook } from './views/Cook';
import { HouseholdView } from './views/Household';
import { Pantry } from './views/Pantry';
import { Recipes } from './views/Recipes';
import { Shopping } from './views/Shopping';

export interface Data {
  uid: string; hid: string; house: Household; aliases: Record<string, string>;
  pantry: PantryItem[]; recipes: Recipe[]; people: Person[]; shopping: ShoppingItem[];
  /** manual (household) + automatic (Migros, refreshed daily by CI) */
  promos: Promo[]; manualPromos: Promo[]; autoPromos: Promo[]; promosUpdated: string | null;
  col: (name: string) => string;
}

// 24px line icons drawn for this app: jar, pan, book, basket, house
const ICON = {
  vorrat: 'M8 3h8M9 3v3a3 3 0 0 0-3 3v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9a3 3 0 0 0-3-3V3M6 12h12',
  kochen: 'M3 13a7 7 0 0 0 14 0zM17 13h4M8 9c0-1.5 1-1.5 1-3M12 9c0-1.5 1-1.5 1-3',
  rezepte: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7h6',
  einkauf: 'M3 9h18l-2.2 10.2a1 1 0 0 1-1 .8H6.2a1 1 0 0 1-1-.8zM8 9l3.5-6M16 9l-3.5-6M9 13v3M15 13v3',
  haushalt: 'M3 11l9-7.5 9 7.5M5.5 9.5V20h13V9.5M10 20v-5h4v5',
};
const TABS = [['vorrat', 'Vorrat'], ['kochen', 'Kochen'], ['rezepte', 'Rezepte'], ['einkauf', 'Einkauf'], ['haushalt', 'Haushalt']] as const;
type Tab = (typeof TABS)[number][0];

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const me = useDoc<{ hid?: string }>(user ? `users/${user.uid}` : null);

  if (user === undefined || (user && me === undefined)) return <Center>Laden…</Center>;
  if (!user) return <Login />;
  if (me instanceof Error) return <Center>Fehler: {deErr(me)}</Center>;
  if (!me?.hid) return <Setup user={user} />;
  return <Household user={user} hid={me.hid} />;
}

const Center = ({ children }: { children: any }) => <main class="center">{children}</main>;

function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const run = (p: Promise<unknown>) => { setErr(''); setInfo(''); return p.catch((e) => setErr(deErr(e))); };
  const reg = mode === 'register';
  return (
    <Center>
      <h1 class="brand">Menüplaner</h1>
      <p class="lede">Was ist da, was kochen wir, was fehlt noch? Für alle im Haushalt, auf jedem Handy.</p>
      <section class="card">
        <button class="wide" onClick={() => run(loginGoogle())}>Mit Google anmelden</button>
        <p class="muted divider">oder mit E-Mail</p>
        <form class="form" onSubmit={(e) => { e.preventDefault(); run(reg ? register(name, email, pw) : loginEmail(email, pw)); }}>
          {reg && <label>Name<input required autoComplete="name" value={name} onInput={(e) => setName(e.currentTarget.value)} /></label>}
          <label>E-Mail<input type="email" required autoComplete="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} /></label>
          <label>Passwort<input type="password" required minLength={6} autoComplete={reg ? 'new-password' : 'current-password'} value={pw} onInput={(e) => setPw(e.currentTarget.value)} /></label>
          <button class="primary wide">{reg ? 'Konto erstellen' : 'Anmelden'}</button>
        </form>
        <div class="row">
          <button class="link" onClick={() => { setMode(reg ? 'login' : 'register'); setErr(''); }}>{reg ? 'Schon ein Konto? Anmelden' : 'Neu hier? Konto erstellen'}</button>
          {!reg && <button class="link" onClick={() => (email.trim() ? run(resetPassword(email).then(() => setInfo('E-Mail zum Zurücksetzen des Passworts wurde gesendet.'))) : setErr('Bitte zuerst die E-Mail-Adresse eingeben.'))}>Passwort vergessen?</button>}
        </div>
        {err && <p class="error" role="alert">{err}</p>}
        {info && <p class="ok" role="status">{info}</p>}
      </section>
    </Center>
  );
}

const nameOf = (u: User) => u.displayName || u.email || 'Unbekannt';

function Setup({ user }: { user: User }) {
  const join = new URLSearchParams(location.search).get('join');
  const [name, setName] = useState('Unser Haushalt');
  const [link, setLink] = useState(join ?? '');
  const [err, setErr] = useState('');
  const run = (p: Promise<unknown>) => p.catch((e) => setErr(deErr(e)));
  const hidFrom = (s: string) => (s.match(/join=([\w-]+)/)?.[1] ?? s).trim();
  return (
    <Center>
      <h1>Willkommen, {nameOf(user)}</h1>
      <section class="card">
        <h2>Neuen Haushalt erstellen</h2>
        <input value={name} onInput={(e) => setName(e.currentTarget.value)} aria-label="Name des Haushalts" />
        <button class="primary" onClick={() => run(createHousehold(user.uid, nameOf(user), name.trim() || 'Haushalt'))}>Erstellen</button>
      </section>
      <section class="card">
        <h2>Einem Haushalt beitreten</h2>
        <p class="muted">Einladungslink oder -code von jemandem aus dem Haushalt einfügen.</p>
        <input value={link} onInput={(e) => setLink(e.currentTarget.value)} placeholder="Einladungslink" aria-label="Einladungslink" />
        <button disabled={!link.trim()} onClick={() => run(requestJoin(user.uid, nameOf(user), hidFrom(link)))}>Beitritt anfragen</button>
      </section>
      {err && <p class="error">{err}</p>}
      <button class="link" onClick={logout}>Abmelden</button>
    </Center>
  );
}

function Household({ user, hid }: { user: User; hid: string }) {
  const house = useDoc<Household>(`households/${hid}`);
  if (house === undefined) return <Center>Laden…</Center>;
  if (house instanceof Error || house === null) return <Pending user={user} hid={hid} />;
  return <Main uid={user.uid} hid={hid} house={house} />;
}

function Pending({ user, hid }: { user: User; hid: string }) {
  return (
    <Center>
      <h1>Warte auf Freigabe</h1>
      <p>Jemand aus dem Haushalt muss deine Anfrage unter <b>Haushalt → Anfragen</b> bestätigen.</p>
      <p class="muted">Diese Seite aktualisiert sich automatisch.</p>
      <button class="link" onClick={() => import('./firebase').then((f) => f.leaveHousehold(user.uid))}>Anfrage abbrechen</button>
      <p class="muted small">Code: {hid}</p>
    </Center>
  );
}

function Main({ uid, hid, house }: { uid: string; hid: string; house: Household }) {
  const [tab, setTab] = useState<Tab>((location.hash.slice(1) as Tab) || 'kochen');
  useEffect(() => { history.replaceState(null, '', `#${tab}`); }, [tab]);
  const col = (n: string) => `households/${hid}/${n}`;
  const pantry = useCol<PantryItem>(col('pantry'));
  const own = useCol<Recipe>(col('recipes'));
  const people = useCol<Person>(col('people'));
  const shopping = useCol<ShoppingItem>(col('shopping'));
  const today = new Date().toISOString().slice(0, 10);
  const manualPromos = (house.promos ?? []).filter((p) => !p.until || p.until >= today);
  const [auto, setAuto] = useState<{ updated: string | null; items: Promo[] }>({ updated: null, items: [] });
  useEffect(() => { fetch('promos.json').then((r) => r.json()).then(setAuto).catch(() => {}); }, []);
  const promos = [...manualPromos, ...auto.items];
  const recipes = useMemo(() => [...own, ...BUILTIN], [own]);
  const d: Data = { uid, hid, house, aliases: house.aliases ?? {}, pantry, recipes, people, shopping, promos, manualPromos, autoPromos: auto.items, promosUpdated: auto.updated, col };
  const View = { vorrat: Pantry, kochen: Cook, rezepte: Recipes, einkauf: Shopping, haushalt: HouseholdView }[tab];
  return (
    <>
      <header>
        <h1>{house.name}</h1>
        <p>{new Date().toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </header>
      <main><View d={d} /></main>
      <nav class="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[id]} /></svg>{label}{id === 'einkauf' && shopping.some((s) => !s.done) ? <i class="dot" aria-hidden="true" /> : null}
          </button>
        ))}
      </nav>
    </>
  );
}
