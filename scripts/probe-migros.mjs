// Temporary diagnostic (CI only): shows response shapes of the working Migros endpoints.
import { MigrosAPI } from 'migros-api-wrapper';
const why = (e) => `${e?.response?.status ?? ''} ${JSON.stringify(e?.response?.data ?? e?.message).slice(0, 300)}`;
const { token } = await MigrosAPI.account.oauth2.getGuestToken();
try {
  const r = await MigrosAPI.products.productSearch.searchProduct({ query: 'Hackfleisch', language: 'de' }, {}, token);
  console.log('SEARCH keys', Object.keys(r ?? {}), JSON.stringify(r).slice(0, 700));
  const ids = (r.productIds ?? []).slice(0, 12).map(Number);
  const cards = await MigrosAPI.products.productDisplay.getProductCards({ productFilter: { uids: ids } }, token);
  const list = Array.isArray(cards) ? cards : Object.values(cards ?? {});
  console.log('CARDS type', Array.isArray(cards) ? 'array' : typeof cards, 'n', list.length);
  console.log('CARD0', JSON.stringify(list[0]).slice(0, 2500));
  const promo = list.find((c) => /promo|discount|aktion|rabatt/i.test(JSON.stringify(c)));
  console.log('PROMO CARD', JSON.stringify(promo ?? null).slice(0, 2500));
} catch (e) { console.log('FAIL', why(e)); }
