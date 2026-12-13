import { describe, expect, it } from 'vitest';
import { lookup } from '../src/data/ingredients';
import { parseLine, parseReceipt } from '../src/lib/parse';
import { addOp, consume, suggest } from '../src/lib/generate';
import type { PantryItem, Recipe } from '../src/lib/types';

describe('lookup', () => {
  it('maps synonyms and noisy names', () => {
    expect(lookup('Rüebli')?.name).toBe('Karotte');
    expect(lookup('Bio Karotten 1kg')?.name).toBe('Karotte');
    expect(lookup('Rote Zwiebeln')?.name).toBe('Rote Zwiebel');
    expect(lookup('foo', { foo: 'Spinat' })?.name).toBe('Spinat');
  });
});

describe('parseLine', () => {
  it.each([
    ['200 g Mehl', 'Mehl', 200, 'g'],
    ['200g Mehl', 'Mehl', 200, 'g'],
    ['1½ EL Olivenöl', 'Olivenöl', 22.5, 'ml'],
    ['2-3 Rüebli, in Scheiben', 'Karotte', 160, 'g'],
    ['2 Zehen Knoblauch', 'Knoblauch', 10, 'g'],
    ['3 Eier', 'Ei', 3, 'Stk'],
    ['5 dl Milch', 'Milch', 500, 'ml'],
    ['1 Dose Kokosmilch', 'Kokosmilch', 400, 'ml'],
    ['Salz', 'Salz', 0, 'g'],
  ])('%s', (line, name, qty, unit) => {
    expect(parseLine(line)).toMatchObject({ name, qty, unit });
  });
});

describe('parseReceipt', () => {
  const text = `MIGROS Baden
M-Classic Rüebli 1kg     2.20 A
Bio Eier 6 St            5.40
2 x 1.95
Vollmilch 1 l   2 x 1.70 3.40
Spaghetti 500g           1.60
Aktion Rabatt           -0.80
TOTAL CHF              12.60
Cumulus Punkte           12.00`;
  const r = parseReceipt(text);
  it('keeps only item lines', () => expect(r.map((l) => l.name)).toEqual(['Karotte', 'Ei', 'Milch', 'Spaghetti']));
  it('derives quantities', () => {
    expect(r[0]).toMatchObject({ qty: 1000, unit: 'g' });
    expect(r[1]).toMatchObject({ qty: 12, unit: 'Stk' }); // 6 St × 2
    expect(r[2]).toMatchObject({ qty: 2000, unit: 'ml' });
  });
});

const R = (id: string, lines: string[], servings = 2): Recipe => ({ id, title: id, servings, steps: [], ingredients: lines.map((l) => parseLine(l)) });
const P = (name: string, qty: number, unit: 'g' | 'ml' | 'Stk', id = name): PantryItem => ({ id, name, qty, unit, category: 'Sonstiges' });

describe('suggest', () => {
  const pantry = [P('Spaghetti', 500, 'g'), P('Gehackte Tomaten', 400, 'g'), P('Zwiebel', 1, 'Stk')];
  const recipes = [
    R('pomodoro', ['200 g Spaghetti', '1 Dose gehackte Tomaten', '1 Zwiebel', 'Salz']),
    R('carbonara', ['200 g Spaghetti', '100 g Speck', '2 Eier', '50 g Parmesan']),
    R('pilz', ['200 g Spaghetti', '250 g Champignons']),
  ];
  const anna = { id: 'a', name: 'Anna', nogo: ['Pilze'], dislikes: [] };
  it('excludes no-go and ranks no-shopping first', () => {
    const s = suggest(recipes, pantry, [anna], [], 2);
    expect(s.map((x) => x.recipe.id)).toEqual(['pomodoro', 'carbonara']);
    expect(s[0].missing).toEqual([]);
    expect(s[1].missing.map((m) => m.name)).toEqual(['Speck', 'Ei', 'Parmesan']);
  });
  it('staples do not inflate coverage', () => {
    const s = suggest([R('salzig', ['200 g Speck', 'Salz', 'Pfeffer'])], [], [], []);
    expect(s[0].coverage).toBe(0);
  });
  it('promo lowers penalty', () => {
    const s = suggest(recipes.slice(1), pantry, [], [{ name: 'M-Classic Speckwürfeli 2x100g', info: '30%' }], 2);
    expect(s.find((x) => x.recipe.id === 'carbonara')!.missing[0]).toMatchObject({ name: 'Speck', promo: '30%' });
  });
  it('vegetarisch excludes meat', () => {
    expect(suggest(recipes, pantry, [{ ...anna, nogo: ['vegetarisch'] }], []).map((x) => x.recipe.id)).not.toContain('carbonara');
  });
  it('scales by servings', () => {
    const s = suggest([recipes[0]], pantry, [], [], 6);
    expect(s[0].missing.find((m) => m.name === 'Spaghetti')?.qty).toBe(100);
  });
});

describe('pantry ops', () => {
  it('consume subtracts across items and units', () => {
    const pantry = [P('Zwiebel', 150, 'g', 'z1'), P('Spaghetti', 500, 'g', 's1')];
    expect(consume(pantry, R('x', ['2 Zwiebeln', '200 g Spaghetti']), 1)).toEqual([
      { type: 'delete', id: 'z1' },
      { type: 'set', id: 's1', qty: 300 },
    ]);
  });
  it('addOp merges compatible units', () => {
    expect(addOp([P('Milch', 500, 'ml', 'm')], 'Vollmilch', 1000, 'ml')).toEqual({ type: 'set', id: 'm', qty: 1500 });
    expect(addOp([], 'Rüebli', 500, 'g')).toMatchObject({ type: 'add', item: { name: 'Karotte', category: 'Gemüse' } });
  });
});

import { BUILTIN } from '../src/data/recipes';
it('every built-in ingredient resolves to the catalog', () => {
  const unknown = BUILTIN.flatMap((r) => r.ingredients.filter((i) => !lookup(i.name)).map((i) => `${r.title}: ${i.raw}`));
  expect(unknown).toEqual([]);
  expect(BUILTIN.length).toBeGreaterThanOrEqual(100);
  expect(new Set(BUILTIN.map((r) => r.title)).size).toBe(BUILTIN.length); // no duplicates
  expect(BUILTIN.every((r) => r.title && r.servings > 0 && r.steps.length > 0)).toBe(true);
});

import { addMany } from '../src/lib/generate';
it('addMany merges duplicates in one batch', () => {
  const ops = addMany([P('Milch', 500, 'ml', 'm')], [{ name: 'Milch', qty: 1000, unit: 'ml' }, { name: 'Rüebli', qty: 500, unit: 'g' }, { name: 'Karotten', qty: 1, unit: 'Stk' }]);
  expect(ops).toEqual([{ type: 'set', id: 'm', qty: 1500 }, { type: 'add', item: { name: 'Karotte', category: 'Gemüse', qty: 580, unit: 'g' } }]);
});

import { promoIngredient } from '../src/lib/generate';
it.each([
  ['M-Classic Rindshackfleisch', 'Hackfleisch'], ['Optigal Pouletbrüstli', 'Pouletbrust'], ['Bio Rüebli', 'Karotte'],
  ['Zweifel Chips Paprika', undefined], ['Milch Drink', undefined], ['Ariel Waschmittel', undefined],
])('promo %s -> %s', (product, ing) => expect(promoIngredient(product)?.name).toBe(ing));

import { sections } from '../src/lib/generate';
describe('sections', () => {
  const pantry = [P('Spaghetti', 500, 'g'), P('Gehackte Tomaten', 400, 'g'), P('Zwiebel', 1, 'Stk')];
  const recipes = [
    R('pomodoro', ['200 g Spaghetti', '1 Dose gehackte Tomaten', '1 Zwiebel']),
    R('carbonara', ['200 g Spaghetti', '100 g Speck', '2 Eier']),
    R('curry', ['500 g Pouletbrust', '1 Dose Kokosmilch', '300 g Reis']),
    R('lachs', ['400 g Lachs', '500 g Kartoffeln']),
  ];
  const promos = [{ name: 'Optigal Pouletbrüstli', info: '-30%' }, { name: 'Bio Reis', info: '-20%' }, { name: 'Lachsfilet', info: '-25%' }];
  const anna = { id: 'a', name: 'Anna', nogo: ['Speck'], dislikes: ['Lachs'] };
  it('splits into in-stock and deal lists, respecting no-gos and dislikes', () => {
    const { ready, deals } = sections(suggest(recipes, pantry, [anna], promos, 2), 2);
    expect(ready.map((s) => s.recipe.id)).toEqual(['pomodoro', 'curry']);
    expect(deals.map((s) => s.recipe.id)).toEqual(['lachs']); // only remaining deal; disliked, so it would sort last
  });
  it('deals rank by number of discounted missing items', () => {
    const { deals } = sections(suggest(recipes, pantry, [], promos, 2), 1);
    expect(deals.map((s) => s.recipe.id)).toEqual(['curry']); // 2 discounted items beat lachs' 1
  });
});
