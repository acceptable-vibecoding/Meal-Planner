// Runs in GitHub Actions: current Migros Aktionen -> public/promos.json, read by the app.
// Unofficial API (migros-api-wrapper). On any failure the previous file stays and the deploy continues.
import { writeFileSync } from 'node:fs';
import { MigrosAPI } from 'migros-api-wrapper';

const OUT = 'public/promos.json';
const peek = (label, v) => console.log(`${label}:`, JSON.stringify(v)?.slice(0, 600));

// The response shapes are undocumented; collect what we need wherever it sits.
function walk(v, fn) { if (v && typeof v === 'object') { fn(v); for (const x of Object.values(v)) walk(x, fn); } }
const text = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? text(v.text ?? v.description ?? v.label ?? v.value) : undefined);

try {
  const { token } = await MigrosAPI.account.oauth2.getGuestToken();
  const search = await MigrosAPI.products.productDisplay.getProductPromotionSearch({ language: 'de', from: 0, until: 500 }, token);
  peek('promotion search', search);
  const ids = new Set();
  walk(search, (o) => {
    for (const k of ['uids', 'productIds', 'items']) if (Array.isArray(o[k])) for (const x of o[k]) if (/^\d{6,}$/.test(String(x?.uid ?? x?.id ?? x))) ids.add(Number(x?.uid ?? x?.id ?? x));
  });
  if (!ids.size) throw new Error('keine Produkt-IDs in der Antwort');
  const items = new Map();
  const list = [...ids];
  for (let i = 0; i < list.length; i += 50) {
    const cards = await MigrosAPI.products.productDisplay.getProductCards({ productFilter: { uids: list.slice(i, i + 50) } }, token);
    if (!i) peek('first product card', Array.isArray(cards) ? cards[0] : cards);
    walk(cards, (o) => {
      if (typeof o.name !== 'string' || !o.offer) return;
      const promo = o.offer.promotionPrice ?? o.offer.promotion ?? o.offer;
      const info = text(o.offer.badges?.[0]) ?? text(promo?.badges?.[0]) ?? text(promo?.discountText) ?? text(promo?.promotionText) ?? 'Aktion';
      const name = [text(o.brand ?? o.brandLine), o.name].filter(Boolean).join(' ');
      items.set(name, { name, info: info.slice(0, 40) });
    });
  }
  if (!items.size) throw new Error(`keine Produktdaten für ${ids.size} IDs`);
  writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString(), items: [...items.values()] }));
  console.log(`promos: ${items.size} Aktionen gespeichert`);
} catch (e) {
  console.log(`::warning::Migros-Aktionen nicht aktualisiert: ${e?.message ?? e}`);
}
