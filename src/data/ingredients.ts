// Catalog: "Name|Synonyme,...|Basiseinheit|g pro Stück|*" (* = Grundvorrat, immer da)
export const CATEGORIES = ['Gemüse', 'Obst', 'Milch & Eier', 'Fleisch & Fisch', 'Brot & Getreide', 'Vorrat', 'Gewürze & Saucen', 'Tiefkühl', 'Getränke', 'Sonstiges'] as const;
export type Category = (typeof CATEGORIES)[number];

const RAW: Record<Category, string[]> = {
  'Gemüse': [
    'Karotte|Rüebli,Rübli,Möhre,Karotten|g|80', 'Zwiebel|Zwiebeln|g|100', 'Rote Zwiebel|Rote Zwiebeln|g|100', 'Knoblauch|Knoblauchzehe,Knoblauchzehen|g|5',
    'Kartoffel|Kartoffeln,Härdöpfel|g|150', 'Süsskartoffel|Süsskartoffeln|g|250', 'Tomate|Tomaten,Rispentomaten|g|100', 'Cherrytomate|Cherrytomaten,Cherry-Tomaten|g|15',
    'Peperoni|Paprika,Peperoni rot,Peperoni gelb|g|150', 'Zucchetti|Zucchini,Zucchetto|g|200', 'Aubergine|Auberginen|g|300', 'Gurke|Gurken,Salatgurke|g|400',
    'Broccoli|Brokkoli|g|400', 'Blumenkohl|Karfiol|g|600', 'Spinat|Blattspinat|g', 'Lauch|Porree|g|250', 'Sellerie|Knollensellerie|g|500',
    'Stangensellerie|Staudensellerie|g|40', 'Champignons|Pilze,Champignon|g', 'Salat|Kopfsalat,Eisbergsalat,Nüsslisalat|g|300', 'Rucola|Rauke|g',
    'Kürbis|Butternut|g|1000', 'Fenchel|Fenchelknolle|g|250', 'Mais|Maiskörner|g|285', 'Erbsen|Erbsli|g', 'Kohlrabi||g|300', 'Weisskohl|Kabis,Chabis|g|1000',
    'Rotkohl|Rotkabis|g|1000', 'Randen|Rande,Rote Bete|g|200', 'Ingwer||g|30', 'Frühlingszwiebel|Frühlingszwiebeln,Lauchzwiebel|g|20', 'Avocado|Avocados|g|200',
    'Petersilie||g|20', 'Basilikum||g|20', 'Schnittlauch||g|20', 'Koriander|Koriandergrün|g|20', 'Chili|Chilischote,Peperoncini|g|10', 'Grüne Bohnen|Bohnen,Buschbohnen|g', 'Mangold||g|300', 'Spargel|Spargeln,grüne Spargeln|g', 'Pak Choi||g|200', 'Radieschen||g',
  ],
  'Obst': [
    'Apfel|Äpfel|g|150', 'Banane|Bananen|g|120', 'Zitrone|Zitronen|g|100', 'Limette|Limetten|g|60', 'Orange|Orangen|g|200', 'Birne|Birnen|g|170',
    'Beeren|Erdbeeren,Himbeeren,Heidelbeeren|g', 'Trauben||g', 'Ananas||g|1000', 'Mango||g|400',
  ],
  'Milch & Eier': [
    'Ei|Eier|Stk|60', 'Milch|Vollmilch|ml', 'Butter||g', 'Rahm|Vollrahm,Sahne,Halbrahm|ml', 'Saucenhalbrahm|Kochrahm|ml', 'Crème fraîche|Creme fraiche|g',
    'Sauerrahm|saurer Halbrahm|g', 'Joghurt|Jogurt,Naturejoghurt|g', 'Quark|Magerquark,Halbfettquark|g', 'Mozzarella||g|150', 'Parmesan|Sbrinz|g',
    'Reibkäse|geriebener Käse,Gruyère,Emmentaler,Käse|g', 'Feta||g|200', 'Raclettekäse|Raclette|g', 'Frischkäse|Philadelphia|g', 'Mascarpone||g', 'Ricotta||g', 'Gorgonzola||g', 'Halloumi||g|250', 'Hüttenkäse|Cottage Cheese|g',
  ],
  'Fleisch & Fisch': [
    'Hackfleisch|Rindshackfleisch,Gehacktes|g', 'Pouletbrust|Poulet,Hähnchenbrust,Pouletbrüstli,Pouletfleisch|g|150', 'Rindfleisch|Rindsgeschnetzeltes,Rindsplätzli,Rindsvoressen,Voressen,Gulaschfleisch|g',
    'Schweinefleisch|Schweinsgeschnetzeltes,Schweinsplätzli|g', 'Kalbfleisch|Kalbsgeschnetzeltes|g', 'Speck|Speckwürfeli,Bacon|g', 'Schinken|Hinterschinken,Kochschinken|g',
    'Wurst|Cervelat,Bratwurst,Würstchen,Wienerli,Schweinswürstchen|g|120', 'Lachs|Lachsfilet|g|125', 'Thunfisch|Thon|g|130', 'Crevetten|Garnelen,Shrimps|g', 'Fischfilet|Kabeljau,Zander,Pangasius|g|125',
  ],
  'Brot & Getreide': [
    'Spaghetti||g', 'Teigwaren|Pasta,Penne,Hörnli,Fusilli,Nudeln,Makkaroni|g', 'Lasagneblätter|Lasagne|g', 'Reis|Langkornreis,Basmatireis,Jasminreis|g',
    'Risottoreis|Arborio,Carnaroli|g', 'Couscous||g', 'Bulgur||g', 'Quinoa||g', 'Polenta|Maisgriess|g', 'Brot|Ruchbrot,Toastbrot|g|500',
    'Tortillas|Wraps,Tortilla|Stk|40', 'Kuchenteig|Blätterteig,Pizzateig,Wähenteig|g|300', 'Haferflocken|Flocken|g', 'Paniermehl|Paniermehl,Semmelbrösel|g', 'Knöpfli|Spätzli|g', 'Gnocchi||g', 'Tortelloni|Ravioli|g', 'Reisnudeln|Glasnudeln,Mie-Nudeln,Asianudeln|g', 'Gerste|Rollgerste|g', 'Fladenbrot|Pitabrot,Naan|Stk|120', 'Burgerbrötchen|Burger Buns,Brötchen|Stk|70',
  ],
  'Vorrat': [
    'Mehl|Weissmehl,Halbweissmehl|g', 'Zucker|Rohzucker|g', 'Olivenöl||ml', 'Öl|Rapsöl,Sonnenblumenöl,Bratöl|ml', 'Gehackte Tomaten|Pelati,Dosentomaten,Tomaten gehackt|g|400',
    'Passata|Tomatenpassata,Tomatensauce|g', 'Tomatenpüree|Tomatenmark|g', 'Kokosmilch||ml|400', 'Kichererbsen||g|265', 'Kidneybohnen|rote Bohnen|g|250',
    'Linsen|rote Linsen,Berglinsen|g', 'Gemüsebouillon|Bouillon,Gemüsebrühe,Brühe|ml||*', 'Hühnerbouillon|Hühnerbrühe|ml||*', 'Backpulver||g', 'Hefe|Trockenhefe|g',
    'Honig||g', 'Nüsse|Baumnüsse,Mandeln,Haselnüsse,Pinienkerne,Cashewnüsse,Erdnüsse|g', 'Schokolade|Kochschokolade|g', 'Weisswein||ml', 'Rotwein||ml', 'Tofu||g', 'Weisse Bohnen|Cannellini|g|250', 'Sauerkraut||g', 'Oliven||g', 'Kapern||g', 'Erdnussbutter||g',
  ],
  'Gewürze & Saucen': [
    'Salz||g||*', 'Pfeffer||g||*', 'Wasser||ml||*', 'Paprikapulver|Paprika edelsüss|g||*', 'Curry|Currypulver,Currypaste|g', 'Oregano||g||*', 'Muskat|Muskatnuss|g||*',
    'Zimt||g||*', 'Kreuzkümmel|Cumin|g||*', 'Senf||g', 'Sojasauce|Sojasosse|ml', 'Essig|Balsamico,Weissweinessig,Apfelessig|ml', 'Ketchup||g', 'Mayonnaise|Mayo|g',
    'Sambal Oelek|Sriracha|g', 'Pesto|Basilikumpesto|g', 'Thymian||g||*', 'Rosmarin||g||*', 'Lorbeer|Lorbeerblatt|g||*',
  ],
  'Tiefkühl': ['Fischstäbchen||Stk|30', 'Tiefkühlgemüse|TK-Gemüse|g', 'Tiefkühlerbsen|TK-Erbsen|g', 'Pommes|Pommes frites|g', 'Tiefkühlbeeren|TK-Beeren|g'],
  'Getränke': ['Orangensaft|O-Saft|ml', 'Mineralwasser||ml', 'Kaffee||g', 'Tee||g'],
  'Sonstiges': [],
};

export type Unit = 'g' | 'ml' | 'Stk';
export interface Ingredient { name: string; category: Category; unit: Unit; pieceGrams?: number; staple?: boolean }

export const INGREDIENTS: Ingredient[] = [];
const byKey = new Map<string, Ingredient>();

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

for (const cat of CATEGORIES) for (const line of RAW[cat]) {
  const [name, syn, unit, pg, staple] = line.split('|');
  const ing: Ingredient = { name, category: cat, unit: unit as Unit, pieceGrams: pg ? +pg : undefined, staple: staple === '*' };
  INGREDIENTS.push(ing);
  for (const k of [name, ...(syn ? syn.split(',') : [])]) if (!byKey.has(norm(k))) byKey.set(norm(k), ing);
}

/** Resolve free text ("2 Rüebli", "Bio Karotten 1kg") to a catalog ingredient. aliases = user-made mappings. */
export function lookup(text: string, aliases: Record<string, string> = {}): Ingredient | undefined {
  const n = norm(text);
  if (!n) return;
  const alias = aliases[n];
  if (alias) return byKey.get(norm(alias)) ?? { name: alias, category: 'Sonstiges', unit: 'g' };
  const exact = byKey.get(n) ?? byKey.get(n.replace(/(en|n|e|s)$/, ''));
  if (exact) return exact;
  // longest catalog key contained as whole word(s) wins ("bio karotten 1kg" -> karotten)
  let best: Ingredient | undefined, bestLen = 0;
  const padded = ` ${n} `;
  for (const [k, ing] of byKey) if (k.length > bestLen && padded.includes(` ${k} `)) { best = ing; bestLen = k.length; }
  return best;
}
