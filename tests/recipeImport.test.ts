import { expect, it } from 'vitest';
import { recipeFromHtml } from '../src/lib/recipeImport';

it('reads schema.org Recipe inside @graph', () => {
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage' }, {
    '@type': ['Recipe'], name: 'Älplermagronen &amp; Apfelmus', recipeYield: ['4 Personen'], totalTime: 'PT1H5M',
    recipeIngredient: ['300 g Hörnli', '2 Kartoffeln', '2 dl Rahm'],
    recipeInstructions: [{ '@type': 'HowToSection', itemListElement: [{ '@type': 'HowToStep', text: 'Kochen.' }, { '@type': 'HowToStep', text: '<p>Servieren.</p>' }] }],
  }] };
  const html = `<html><script type="application/ld+json">{broken</script><script type="application/ld+json">${JSON.stringify(ld)}</script></html>`;
  const r = recipeFromHtml(html, 'https://x.ch/r');
  expect(r).toMatchObject({ title: 'Älplermagronen & Apfelmus', servings: 4, minutes: 65, steps: ['Kochen.', 'Servieren.'], source: 'https://x.ch/r' });
  expect(r.ingredients.map((i) => [i.name, i.qty, i.unit])).toEqual([['Teigwaren', 300, 'g'], ['Kartoffel', 300, 'g'], ['Rahm', 200, 'ml']]);
});

it('throws without recipe', () => expect(() => recipeFromHtml('<html></html>', 'u')).toThrow(/kein Rezept/));
