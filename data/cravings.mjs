// Craving Translator templates.
//
// Each craving is a curated, keto-by-design skeleton. Components are real
// ingredient ids (fixed, or `oneOf` a small set) with gram amounts, so the
// engine computes honest net carbs from the library — the AI never decides
// whether "keto pizza" is keto; the recipe does.
//
// component shape: { id | oneOf, g, as, hero?, optional? }
//   hero = the chosen ingredient the name is built from (e.g. the protein)
//   optional = ~50% chance of being included (adds variety on reroll)

export const CRAVING_TEMPLATES = [
  {
    id: 'pizza', craving: 'Pizza', icon: '🍕', format: 'bake',
    match: ['pizza', 'margherita', 'pepperoni'],
    swap: 'Almond-flour & mozzarella "fathead" crust instead of wheat.',
    name: () => 'Fathead-crust pizza',
    components: [
      { id: 'almond-flour', g: 30, as: 'crust' },
      { id: 'mozzarella', g: 60, as: 'crust + cheese' },
      { id: 'eggs', g: 25, as: 'bind' },
      { id: 'tomato-paste', g: 14, as: 'sauce' },
      { id: 'basil', g: 4, as: 'finish' },
      { oneOf: ['mushroom', 'olives', 'parmesan'], g: 30, as: 'topping' },
    ],
  },
  {
    id: 'burger', craving: 'Burger', icon: '🍔', format: 'stack',
    match: ['burger', 'cheeseburger', 'hamburger'],
    swap: 'Crisp romaine "bun" instead of brioche.',
    name: () => 'Bunless cheeseburger',
    components: [
      { oneOf: ['ground-beef', 'ground-lamb'], g: 180, as: 'patty' },
      { oneOf: ['cheddar', 'mozzarella'], g: 30, as: 'cheese' },
      { id: 'romaine', g: 60, as: 'bun' },
      { id: 'cherry-tomato', g: 30, as: 'topping' },
      { id: 'mayo', g: 15, as: 'sauce' },
      { id: 'cucumber', g: 20, as: 'pickle', optional: true },
    ],
  },
  {
    id: 'shawarma', craving: 'Shawarma', icon: '🌯', format: 'bowl',
    match: ['shawarma', 'kebab', 'gyro', 'doner', 'donair'],
    swap: 'Piled in a bowl with garlic-yogurt instead of pita.',
    name: (h) => `${h} shawarma bowl`,
    components: [
      { oneOf: ['chicken-thigh', 'lamb-chop'], g: 180, as: 'protein', hero: true },
      { id: 'cumin', g: 2, as: 'spice' },
      { id: 'paprika', g: 2, as: 'spice' },
      { id: 'sumac', g: 2, as: 'spice' },
      { id: 'greek-yogurt', g: 40, as: 'garlic sauce' },
      { id: 'garlic', g: 4, as: 'garlic sauce' },
      { id: 'cucumber', g: 60, as: 'salad' },
      { id: 'cherry-tomato', g: 40, as: 'salad' },
      { id: 'parsley', g: 5, as: 'salad' },
    ],
  },
  {
    id: 'pasta', craving: 'Pasta', icon: '🍝', format: 'bowl',
    match: ['pasta', 'spaghetti', 'noodles', 'alfredo', 'carbonara', 'fettuccine'],
    swap: 'Shirataki or zucchini noodles instead of wheat pasta.',
    name: () => 'Creamy garlic "pasta"',
    components: [
      { oneOf: ['shirataki', 'zucchini'], g: 150, as: 'noodles' },
      { id: 'heavy-cream', g: 40, as: 'sauce' },
      { id: 'butter', g: 8, as: 'sauce' },
      { id: 'garlic', g: 4, as: 'sauce' },
      { oneOf: ['parmesan', 'feta'], g: 15, as: 'cheese' },
      { id: 'parsley', g: 4, as: 'finish' },
    ],
  },
  {
    id: 'tacos', craving: 'Tacos', icon: '🌮', format: 'hand',
    match: ['taco', 'tacos', 'burrito', 'fajita', 'quesadilla'],
    swap: 'Lettuce or cheese-crisp shells instead of tortillas.',
    name: (h) => `${h} tacos`,
    components: [
      { oneOf: ['ground-beef', 'chicken-thigh'], g: 170, as: 'protein', hero: true },
      { id: 'cheddar', g: 30, as: 'cheese' },
      { id: 'romaine', g: 50, as: 'shell' },
      { id: 'avocado', g: 50, as: 'guac' },
      { id: 'cherry-tomato', g: 40, as: 'salsa' },
      { id: 'lime-juice', g: 8, as: 'salsa' },
      { id: 'cilantro', g: 6, as: 'salsa' },
      { id: 'chili', g: 4, as: 'salsa' },
    ],
  },
  {
    id: 'fried-chicken', craving: 'Fried chicken', icon: '🍗', format: 'plate',
    match: ['fried chicken', 'kfc', 'nuggets', 'wings', 'schnitzel', 'katsu'],
    swap: 'Almond-flour & parmesan crust, air-fried — no flour, no deep-frying.',
    name: () => 'Crispy "fried" chicken',
    components: [
      { id: 'chicken-thigh', g: 180, as: 'protein' },
      { id: 'almond-flour', g: 25, as: 'crust' },
      { id: 'parmesan', g: 15, as: 'crust' },
      { id: 'eggs', g: 25, as: 'bind' },
      { id: 'paprika', g: 2, as: 'spice' },
      { oneOf: ['mayo', 'sour-cream'], g: 20, as: 'dip' },
    ],
  },
  {
    id: 'sushi', craving: 'Sushi', icon: '🍣', format: 'bowl',
    match: ['sushi', 'sashimi', 'poke', 'maki'],
    swap: 'Riced cauliflower instead of sushi rice.',
    safety: 'sashimi-only-if-sushi-grade',
    name: () => 'Cauliflower-rice poke bowl',
    components: [
      { id: 'salmon', g: 150, as: 'fish' },
      { id: 'cauliflower', g: 120, as: 'rice' },
      { id: 'cucumber', g: 50, as: 'veg' },
      { id: 'avocado', g: 50, as: 'veg' },
      { id: 'tamari', g: 10, as: 'sauce' },
      { id: 'sesame-seeds', g: 6, as: 'finish' },
      { id: 'ginger', g: 4, as: 'finish' },
    ],
  },
  {
    id: 'ramen', craving: 'Ramen', icon: '🍜', format: 'bowl',
    match: ['ramen', 'pho', 'noodle soup', 'udon'],
    swap: 'Shirataki noodles in a rich broth instead of wheat ramen.',
    name: (h) => `${h} shirataki ramen`,
    components: [
      { oneOf: ['chicken-thigh', 'short-rib'], g: 150, as: 'protein', hero: true },
      { id: 'shirataki', g: 150, as: 'noodles' },
      { id: 'eggs', g: 50, as: 'soft egg' },
      { id: 'bok-choy', g: 80, as: 'greens' },
      { id: 'tamari', g: 10, as: 'broth' },
      { id: 'sesame-oil', g: 8, as: 'broth' },
      { id: 'ginger', g: 4, as: 'broth' },
      { id: 'scallion', g: 12, as: 'finish' },
    ],
  },
  {
    id: 'nachos', craving: 'Nachos', icon: '🧀', format: 'share',
    match: ['nachos', 'chips', 'totopos'],
    swap: 'Baked cheddar crisps instead of corn chips.',
    name: () => 'Cheese-crisp nachos',
    components: [
      { id: 'cheddar', g: 40, as: 'crisps' },
      { id: 'ground-beef', g: 150, as: 'beef' },
      { id: 'avocado', g: 50, as: 'guac' },
      { id: 'sour-cream', g: 30, as: 'topping' },
      { id: 'cherry-tomato', g: 40, as: 'salsa' },
      { id: 'chili', g: 5, as: 'jalapeño' },
      { id: 'cilantro', g: 5, as: 'finish' },
    ],
  },
  {
    id: 'mac-cheese', craving: 'Mac & cheese', icon: '🧀', format: 'bake',
    match: ['mac', 'mac and cheese', 'mac & cheese', 'macaroni'],
    swap: 'Cauliflower florets instead of macaroni.',
    name: () => 'Cauliflower mac & cheese',
    components: [
      { id: 'cauliflower', g: 150, as: 'base' },
      { id: 'cheddar', g: 40, as: 'cheese' },
      { id: 'heavy-cream', g: 40, as: 'sauce' },
      { id: 'butter', g: 8, as: 'sauce' },
      { id: 'parmesan', g: 12, as: 'top' },
    ],
  },
  {
    id: 'cheesecake', craving: 'Cheesecake', icon: '🍰', format: 'bake',
    match: ['cheesecake', 'cake', 'dessert', 'sweet'],
    swap: 'Almond-flour crust, erythritol instead of sugar.',
    name: () => 'Keto cheesecake',
    components: [
      { id: 'cream-cheese', g: 60, as: 'filling' },
      { id: 'almond-flour', g: 25, as: 'crust' },
      { id: 'erythritol', g: 15, as: 'sweetener' },
      { id: 'eggs', g: 25, as: 'bind' },
      { id: 'vanilla', g: 3, as: 'flavor' },
      { oneOf: ['raspberries', 'strawberries'], g: 30, as: 'topping' },
    ],
  },
  {
    id: 'curry-rice', craving: 'Curry & rice', icon: '🍛', format: 'bowl',
    match: ['curry', 'tikka', 'masala', 'korma', 'rice'],
    swap: 'Cauliflower rice instead of basmati.',
    name: (h) => `${h} curry, cauliflower rice`,
    components: [
      { oneOf: ['chicken-thigh', 'shrimp', 'lamb-chop'], g: 170, as: 'protein', hero: true },
      { id: 'coconut-milk', g: 60, as: 'curry' },
      { id: 'garam-masala', g: 3, as: 'curry' },
      { id: 'garlic', g: 4, as: 'curry' },
      { id: 'ginger', g: 5, as: 'curry' },
      { id: 'chili', g: 4, as: 'curry' },
      { id: 'cauliflower', g: 120, as: 'rice' },
      { id: 'cilantro', g: 6, as: 'finish' },
    ],
  },
  {
    id: 'lasagna', craving: 'Lasagna', icon: '🍝', format: 'bake',
    match: ['lasagna', 'lasagne'],
    swap: 'Zucchini sheets instead of pasta.',
    name: () => 'Zucchini lasagna',
    components: [
      { id: 'zucchini', g: 150, as: 'sheets' },
      { id: 'ground-beef', g: 150, as: 'ragù' },
      { id: 'tomato-paste', g: 15, as: 'sauce' },
      { id: 'ricotta', g: 50, as: 'cheese' },
      { id: 'mozzarella', g: 40, as: 'cheese' },
      { id: 'basil', g: 4, as: 'finish' },
    ],
  },
  {
    id: 'chicken-parm', craving: 'Chicken parm', icon: '🍗', format: 'bake',
    match: ['chicken parm', 'parmigiana', 'parmesan chicken'],
    swap: 'Almond-flour & parmesan crust instead of breadcrumbs.',
    name: () => 'Chicken parmigiana',
    components: [
      { id: 'chicken-thigh', g: 180, as: 'chicken' },
      { id: 'almond-flour', g: 22, as: 'crust' },
      { id: 'parmesan', g: 15, as: 'crust' },
      { id: 'eggs', g: 25, as: 'bind' },
      { id: 'tomato-paste', g: 15, as: 'sauce' },
      { id: 'mozzarella', g: 40, as: 'cheese' },
    ],
  },
  {
    id: 'philly', craving: 'Philly cheesesteak', icon: '🥩', format: 'bowl',
    match: ['philly', 'cheesesteak', 'steak sandwich'],
    swap: 'In a bowl / pepper boat instead of a hoagie.',
    name: (h) => `${h} cheesesteak bowl`,
    components: [
      { oneOf: ['ribeye', 'beef-tenderloin'], g: 170, as: 'steak', hero: true },
      { id: 'bell-pepper', g: 60, as: 'peppers' },
      { id: 'mushroom', g: 60, as: 'mushroom' },
      { oneOf: ['cheddar', 'mozzarella'], g: 35, as: 'cheese' },
      { id: 'butter', g: 8, as: 'fat' },
    ],
  },
  {
    id: 'buffalo-wings', craving: 'Buffalo wings', icon: '🔥', format: 'share',
    match: ['buffalo', 'wings', 'hot wings'],
    swap: 'Air-fried wings, sugar-free hot sauce, sour-cream ranch.',
    name: () => 'Buffalo wings, ranch',
    components: [
      { id: 'chicken-thigh', g: 200, as: 'wings' },
      { id: 'hot-sauce', g: 20, as: 'buffalo' },
      { id: 'butter', g: 10, as: 'buffalo' },
      { id: 'sour-cream', g: 30, as: 'ranch' },
      { id: 'dill', g: 3, as: 'ranch' },
      { id: 'cucumber', g: 50, as: 'crudité', optional: true },
    ],
  },
  {
    id: 'pad-thai', craving: 'Pad thai', icon: '🍜', format: 'bowl',
    match: ['pad thai', 'pad-thai', 'thai noodles'],
    swap: 'Shirataki noodles, peanut-lime sauce, no sugar.',
    name: (h) => `${h} pad thai`,
    components: [
      { oneOf: ['shrimp', 'chicken-thigh'], g: 160, as: 'protein', hero: true },
      { id: 'shirataki', g: 150, as: 'noodles' },
      { id: 'eggs', g: 50, as: 'egg' },
      { id: 'peanut-butter', g: 16, as: 'sauce' },
      { id: 'lime-juice', g: 8, as: 'sauce' },
      { id: 'fish-sauce', g: 6, as: 'sauce' },
      { id: 'scallion', g: 12, as: 'finish' },
      { id: 'chili', g: 3, as: 'finish' },
    ],
  },
  {
    id: 'fish-chips', craving: 'Fish & chips', icon: '🐟', format: 'plate',
    match: ['fish and chips', 'fish & chips', 'fish chips', 'battered fish'],
    swap: 'Almond-flour batter; zucchini "chips".',
    name: () => 'Fish & zucchini chips',
    components: [
      { id: 'cod', g: 180, as: 'fish' },
      { id: 'almond-flour', g: 25, as: 'batter' },
      { id: 'eggs', g: 25, as: 'batter' },
      { id: 'zucchini', g: 120, as: 'chips' },
      { id: 'mayo', g: 15, as: 'tartar' },
      { id: 'lemon-juice', g: 6, as: 'finish' },
    ],
  },
  {
    id: 'pancakes', craving: 'Pancakes', icon: '🥞', format: 'stack',
    match: ['pancake', 'pancakes', 'flapjack', 'flapjacks', 'waffle', 'waffles', 'crepe', 'crepes', 'french toast'],
    swap: 'Almond-flour batter; erythritol, not sugar or syrup.',
    name: () => 'Almond-flour pancakes',
    components: [
      { id: 'almond-flour', g: 40, as: 'batter' },
      { id: 'eggs', g: 50, as: 'batter' },
      { id: 'erythritol', g: 10, as: 'sweetener' },
      { id: 'butter', g: 12, as: 'cook' },
      { oneOf: ['raspberries', 'blueberries', 'strawberries'], g: 40, as: 'topping' },
      { id: 'dessert-cream', g: 30, as: 'cream', optional: true },
    ],
  },
];

const BY_ID = Object.fromEntries(CRAVING_TEMPLATES.map((t) => [t.id, t]));
export const cravingTemplate = (id) => BY_ID[id];

// --- smart free-text matching ---
const tokenize = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const singular = (w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
function editDistance(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

// Map free text ("I want a burger", "spagetti", "pancakes") to the nearest craving.
// Word-boundary + fuzzy scoring, so a substring like "cake" inside "pancake" can't false-match.
export function matchCraving(text) {
  if (!text) return null;
  const q = text.toLowerCase().trim();
  const qTokens = tokenize(q).map(singular);
  if (!qTokens.length) return null;

  let best = null, bestScore = 0;
  for (const t of CRAVING_TEMPLATES) {
    let top = 0, matched = 0; // best single-keyword score, and how many keywords matched
    for (const raw of t.match) {
      const m = raw.toLowerCase();
      let score = 0;
      if (q === m) score = 1;                          // exact phrase
      else if (m.includes(' ')) {                      // multi-word keyword: needs the phrase
        if (q.includes(m)) score = 0.95;
      } else {
        const mn = singular(m);
        for (const tok of qTokens) {
          if (tok === mn) score = Math.max(score, 0.9); // whole-word match
          else if (Math.min(tok.length, mn.length) >= 4 && (tok.startsWith(mn) || mn.startsWith(tok))) score = Math.max(score, 0.72);
          else if (Math.max(tok.length, mn.length) >= 5) { // fuzzy: catch typos
            const d = editDistance(tok, mn);
            if (d <= (Math.max(tok.length, mn.length) >= 7 ? 2 : 1)) score = Math.max(score, 0.75 - d * 0.05);
          }
        }
      }
      if (score >= 0.6) matched++;
      top = Math.max(top, score);
    }
    // reward matching more of a craving's keywords: 'buffalo' + 'wings' beats just 'wings'
    const tScore = top > 0 ? top + 0.12 * Math.max(0, matched - 1) : 0;
    if (tScore > bestScore) { bestScore = tScore; best = t; }
  }
  return bestScore >= 0.6 ? best : null;
}
