import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getAuth, GoogleAuthProvider, sendPasswordResetEmail, signInAnonymously,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile,
} from 'firebase/auth';
import {
  addDoc, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, initializeFirestore, onSnapshot,
  persistentLocalCache, persistentMultipleTabManager, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore';
import { useEffect, useState } from 'preact/hooks';
import type { Op } from './lib/generate';
import type { Promo } from './lib/types';

// Public web config: identifies the project, grants nothing. Access is enforced by firestore.rules.
const app = initializeApp({
  apiKey: 'AIzaSyBl0QUUF6hqVDywl4GJwacJispNyKNrTZU',
  authDomain: 'meal-planner-e3897.firebaseapp.com',
  projectId: 'meal-planner-e3897',
  storageBucket: 'meal-planner-e3897.firebasestorage.app',
  messagingSenderId: '168052865553',
  appId: '1:168052865553:web:566fec3df8a05dd1df8fb0',
});

// Local emulator for tests: dev server or `vite build --mode emu`, never in the real build.
export const EMU = (import.meta.env.DEV || import.meta.env.MODE === 'emu') && new URLSearchParams(location.search).has('emu');
export const auth = getAuth(app);
export const db = initializeFirestore(app, EMU ? {} : { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
if (EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }

auth.languageCode = 'de'; // German password-reset mails and Google popup

export const loginGoogle = () => (EMU ? signInAnonymously(auth) : signInWithPopup(auth, new GoogleAuthProvider()));
export const loginEmail = (email: string, pw: string) => signInWithEmailAndPassword(auth, email.trim(), pw);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email.trim());
export async function register(name: string, email: string, pw: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), pw);
  await updateProfile(user, { displayName: name.trim() });
}

const ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'E-Mail oder Passwort ist falsch.',
  'auth/wrong-password': 'E-Mail oder Passwort ist falsch.',
  'auth/user-not-found': 'E-Mail oder Passwort ist falsch.',
  'auth/invalid-email': 'Ungültige E-Mail-Adresse.',
  'auth/missing-password': 'Bitte ein Passwort eingeben.',
  'auth/missing-email': 'Bitte eine E-Mail-Adresse eingeben.',
  'auth/email-already-in-use': 'Für diese E-Mail gibt es schon ein Konto. Bitte anmelden.',
  'auth/weak-password': 'Das Passwort muss mindestens 6 Zeichen haben.',
  'auth/popup-closed-by-user': 'Anmeldung abgebrochen.',
  'auth/cancelled-popup-request': 'Anmeldung abgebrochen.',
  'auth/popup-blocked': 'Das Anmeldefenster wurde blockiert. Bitte Popups für diese Seite erlauben.',
  'auth/too-many-requests': 'Zu viele Versuche. Bitte später erneut versuchen.',
  'auth/network-request-failed': 'Keine Verbindung. Bitte Internet prüfen.',
  'auth/operation-not-allowed': 'Diese Anmeldeart ist in Firebase nicht aktiviert.',
  'auth/unauthorized-domain': 'Diese Adresse ist in Firebase nicht freigegeben (Authorized domains).',
  'auth/account-exists-with-different-credential': 'Für diese E-Mail gibt es schon ein Konto mit einer anderen Anmeldeart.',
  'permission-denied': 'Keine Berechtigung.',
  'not-found': 'Nicht gefunden.',
  'unavailable': 'Keine Verbindung. Bitte Internet prüfen.',
};
/** Firebase error -> German message for the UI. */
export const deErr = (e: unknown) => {
  const code = (e as { code?: string })?.code ?? '';
  return ERRORS[code] ?? `Unerwarteter Fehler${code ? ` (${code})` : ''}.`;
};
export const logout = () => signOut(auth);

export interface Household { name: string; members: string[]; names: Record<string, string>; aliases?: Record<string, string>; promos?: Promo[] }

/** Live document. undefined = loading, null = missing, Error = no access. */
export function useDoc<T>(path: string | null): T | null | undefined | Error {
  const [v, setV] = useState<T | null | undefined | Error>(undefined);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!path) { setV(null); return; }
    // A listener dies on its first error (e.g. not yet a member, or doc not yet on server): resubscribe.
    let t: ReturnType<typeof setTimeout>;
    const off = onSnapshot(doc(db, path), (s) => setV(s.exists() ? (s.data() as T) : null), (e) => { setV(e); t = setTimeout(() => setRetry((r) => r + 1), 3000); });
    return () => { off(); clearTimeout(t); };
  }, [path, retry]);
  return v;
}

export function useCol<T>(path: string | null): T[] {
  const [v, setV] = useState<T[]>([]);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!path) return;
    let t: ReturnType<typeof setTimeout>;
    const off = onSnapshot(collection(db, path), (s) => setV(s.docs.map((d) => ({ ...d.data(), id: d.id }) as T)), (e) => { console.warn(path, e.code); t = setTimeout(() => setRetry((r) => r + 1), 3000); });
    return () => { off(); clearTimeout(t); };
  }, [path, retry]);
  return v;
}

const strip = <T extends { id?: string }>(o: T) => { const { id: _, ...rest } = o; return rest; };
export const add = (col: string, data: object) => addDoc(collection(db, col), strip(data));
export const put = (col: string, id: string, data: object) => setDoc(doc(db, col, id), strip(data));
export const patch = (col: string, id: string, data: object) => updateDoc(doc(db, col, id), data);
export const remove = (col: string, id: string) => deleteDoc(doc(db, col, id));

export async function applyOps(col: string, ops: Op[]) {
  const b = writeBatch(db);
  for (const op of ops) {
    if (op.type === 'add') b.set(doc(collection(db, col)), op.item);
    else if (op.type === 'set') b.update(doc(db, col, op.id), { qty: op.qty });
    else b.delete(doc(db, col, op.id));
  }
  await b.commit();
}

export async function createHousehold(uid: string, displayName: string, name: string) {
  const ref = doc(collection(db, 'households'));
  // household must exist on the server before users/{uid} points at it, else the first read is denied
  await setDoc(ref, { name, members: [uid], names: { [uid]: displayName }, aliases: {} } satisfies Household);
  await setDoc(doc(db, 'users', uid), { hid: ref.id });
  return ref.id;
}

export async function requestJoin(uid: string, displayName: string, hid: string) {
  await setDoc(doc(db, 'users', uid), { hid });
  await setDoc(doc(db, 'households', hid, 'joinRequests', uid), { name: displayName, at: Date.now() });
}

export async function approve(hid: string, uid: string, name: string) {
  await updateDoc(doc(db, 'households', hid), { members: arrayUnion(uid), [`names.${uid}`]: name });
  await deleteDoc(doc(db, 'households', hid, 'joinRequests', uid));
}

export const leaveHousehold = (uid: string) => setDoc(doc(db, 'users', uid), { hid: deleteField() }, { merge: true });
