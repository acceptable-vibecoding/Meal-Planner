import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { deleteDoc, doc, getDoc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { afterAll, beforeAll, expect, it } from 'vitest';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-meal', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'households/h1'), { name: 'Familie', members: ['alice'], names: { alice: 'Alice' } });
    await setDoc(doc(c.firestore(), 'households/h1/pantry/p1'), { name: 'Reis', qty: 500, unit: 'g' });
  });
});
afterAll(() => env.cleanup());

const as = (uid: string | null) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();

it('members read and write household data', async () => {
  await assertSucceeds(getDoc(doc(as('alice'), 'households/h1/pantry/p1')));
  await assertSucceeds(setDoc(doc(as('alice'), 'households/h1/shopping/s1'), { name: 'Milch' }));
});
it('strangers and anonymous visitors cannot read or write', async () => {
  await assertFails(getDoc(doc(as('mallory'), 'households/h1')));
  await assertFails(getDoc(doc(as('mallory'), 'households/h1/pantry/p1')));
  await assertFails(setDoc(doc(as('mallory'), 'households/h1/pantry/x'), { name: 'Gift' }));
  await assertFails(getDoc(doc(as(null), 'households/h1/pantry/p1')));
});
it('stranger cannot add themselves as member', async () => {
  await assertFails(updateDoc(doc(as('mallory'), 'households/h1'), { members: arrayUnion('mallory') }));
});
it('household creation must list only the creator', async () => {
  await assertSucceeds(setDoc(doc(as('bob'), 'households/h2'), { name: 'B', members: ['bob'], names: {} }));
  await assertFails(setDoc(doc(as('bob'), 'households/h3'), { name: 'B', members: ['bob', 'alice'], names: {} }));
});
it('join request flow', async () => {
  await assertFails(setDoc(doc(as('carol'), 'households/h1/joinRequests/dave'), { name: 'x', at: 1 }));
  await assertFails(setDoc(doc(as('carol'), 'households/h1/joinRequests/carol'), { name: 'x', at: 1, members: ['carol'] }));
  await assertSucceeds(setDoc(doc(as('carol'), 'households/h1/joinRequests/carol'), { name: 'Carol', at: 1 }));
  await assertFails(getDoc(doc(as('carol'), 'households/h1/pantry/p1')));
  await assertSucceeds(getDoc(doc(as('alice'), 'households/h1/joinRequests/carol')));
  await assertSucceeds(updateDoc(doc(as('alice'), 'households/h1'), { members: arrayUnion('carol') }));
  await assertSucceeds(deleteDoc(doc(as('alice'), 'households/h1/joinRequests/carol')));
  await assertSucceeds(getDoc(doc(as('carol'), 'households/h1/pantry/p1')));
});
it('user docs are private', async () => {
  await assertSucceeds(setDoc(doc(as('bob'), 'users/bob'), { hid: 'h1' }));
  await assertFails(getDoc(doc(as('alice'), 'users/bob')));
  expect(true).toBe(true);
});
