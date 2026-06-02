// The variation engine: composes coherent keto meals from slots, avoids
// repeats, honors the fridge, and enforces the per-meal net-carb budget.
//
// It never invents food — it only combines ids that exist in the library, so
// every result is keto-legal and every macro is computed from real data.

import { BY_ID, BY_CAT, ingredient } from '../data/ingredients.mjs';
import { CUISINES, METHODS, SAUCES, TEXTURES, TWISTS, BREAKFAST_TEMPLATES, DESSERT_TEMPLATES } from '../data/profiles.mjs';
import { sumMacros, round } from './netcarbs.mjs';

export const CARB_CEILING = { breakfast: 9, main: 10, dessert: 7 };

// ── small random helpers (plain Node runtime — Math.random is fine here) ──
const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
function weightedChoice(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return choice(items);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}
const intersect = (a, b) => a.filter((x) => b.includes(x));
const nameOf = (id) => ingredient(id).name;

function partLines(parts, role) {
  return parts.map(([id, grams]) => ({ id, name: nameOf(id), grams, role }));
}

function uid(signature) {
  return `${signature}#${Math.random().toString(36).slice(2, 7)}`;
}

// ───────────────────────────── MAIN ─────────────────────────────
const PREMIUM = new Set(['duck-breast', 'ribeye', 'beef-tenderloin', 'lamb-chop', 'salmon', 'sea-bass', 'short-rib', 'tuna']);

function pickAvoid(arr, recent, penalty = 0.3) {
  return weightedChoice(arr, arr.map((x) => (recent.has(x) ? penalty : 1)));
}

function generateMain(opts) {
  const { exclude = {}, fridge = null, carbCeiling = CARB_CEILING.main, style = null } = opts;
  const recentSig = new Set(exclude.signatures || []);
  const disliked = new Set(exclude.disliked || []);
  const recentProteins = new Set(exclude.recentProteins || []);
  const recentCuisines = new Set(exclude.recentCuisines || []);

  let proteinPool = BY_CAT.protein.filter((p) => !p.breakfast);
  if (fridge?.length) {
    const fp = proteinPool.filter((p) => fridge.includes(p.id));
    if (fp.length) proteinPool = fp;
  }
  // When the fridge lists vegetables, the meal MUST use them.
  const fridgeVeg = fridge?.length ? fridge.filter((id) => BY_ID[id]?.cat === 'veg') : [];
  // Avoid repeating recent methods/sauces/twists (parsed from recent signatures) so
  // consecutive shuffles feel different — not just a new protein.
  const recentMethods = new Set(), recentSauces = new Set(), recentTwists = new Set();
  for (const sig of (exclude.signatures || []).slice(-8)) {
    const [, m, , s, tw] = sig.split('|');
    if (m) recentMethods.add(m);
    if (s) recentSauces.add(s);
    if (tw) recentTwists.add(tw);
  }
  const twistKeys = Object.keys(TWISTS);

  let best = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const protein = weightedChoice(proteinPool, proteinPool.map((p) => {
      let w = recentProteins.has(p.id) ? 0.25 : 1;
      if (style === 'restaurant' && PREMIUM.has(p.id)) w *= 4; // restaurant leans premium cuts
      return w;
    }));
    const cuisineKeys = (protein.cuisines || Object.keys(CUISINES)).filter((c) => CUISINES[c]);
    const cuisine = weightedChoice(cuisineKeys, cuisineKeys.map((c) => (recentCuisines.has(c) ? 0.3 : 1)));
    const C = CUISINES[cuisine];

    let methodPool = intersect(protein.methods, C.methods);
    methodPool = methodPool.length ? methodPool : protein.methods;
    if (style === 'restaurant') { const refined = methodPool.filter((m) => m !== 'air-fry'); if (refined.length) methodPool = refined; }
    const method = pickAvoid(methodPool, recentMethods);
    const sauce = pickAvoid(C.sauces, recentSauces);

    const veg = choice(fridgeVeg.length ? fridgeVeg : C.veg);
    const fat = choice(C.fats);
    const texture = choice(C.textures);

    // twist: compatible with the cuisine, and not basically the same as the sauce
    const sauceIds = new Set((SAUCES[sauce].parts || []).map((p) => p[0]));
    let twistPool = twistKeys.filter((k) => TWISTS[k].cuisines.includes(cuisine) && TWISTS[k].parts.filter((p) => sauceIds.has(p[0])).length < 2);
    if (!twistPool.length) twistPool = twistKeys.filter((k) => TWISTS[k].cuisines.includes(cuisine));
    if (!twistPool.length) twistPool = twistKeys;
    const twist = pickAvoid(twistPool, recentTwists);
    const TW = TWISTS[twist];

    const signature = `${protein.id}|${method}|${cuisine}|${sauce}|${twist}`;
    if (disliked.has(signature) && attempt < 48) continue;
    if (recentSig.has(signature) && attempt < 36) continue;

    let lines = [
      { id: protein.id, name: protein.name, grams: protein.portion, role: 'protein' },
      ...partLines(TW.parts, 'twist'),
      { id: veg, name: nameOf(veg), grams: ingredient(veg).portion, role: 'veg' },
      { id: fat, name: nameOf(fat), grams: ingredient(fat).portion, role: 'fat' },
      ...partLines(SAUCES[sauce].parts, 'sauce'),
      ...partLines(TEXTURES[texture].parts, 'texture'),
    ];
    let totals = round(sumMacros(lines));

    if (totals.netCarbs > carbCeiling) { lines = lines.filter((l) => l.role !== 'texture'); totals = round(sumMacros(lines)); } // drop garnish first
    if (totals.netCarbs > carbCeiling) { lines = lines.filter((l) => l.role !== 'fat'); totals = round(sumMacros(lines)); } // then the added cooking fat
    const meal = assembleMain({ protein, cuisine, C, method, sauce, veg, fat, texture, twist, signature, lines, totals });
    if (!best || meal.totals.netCarbs < best.totals.netCarbs) best = meal;
    if (totals.netCarbs <= carbCeiling) return meal;
  }
  best.overBudget = true; // couldn't meet the ceiling — return the lowest-carb option, flagged
  return best;
}

function assembleMain({ protein, cuisine, C, method, sauce, veg, fat, texture, twist, signature, lines, totals }) {
  const M = METHODS[method], TW = TWISTS[twist];
  const slots = {
    proteinId: protein.id, proteinName: protein.name,
    method, methodLabel: M.label,
    cuisine, cuisineLabel: C.label,
    sauce, sauceLabel: SAUCES[sauce].label,
    twist, twistChip: TW.chip, twistAdj: TW.adj, twistVerb: TW.verb,
    veg, vegName: nameOf(veg),
    fat, fatName: nameOf(fat),
    texture, textureLabel: TEXTURES[texture].label,
  };
  return {
    id: uid(signature),
    mealType: 'main',
    signature,
    templateName: buildMainName(slots),
    slots,
    safety: protein.safety,
    lines, totals,
  };
}

// Varied, dish-like names so consecutive plates don't read identically.
function buildMainName(s) {
  const protein = s.proteinName.toLowerCase();
  const sauce = s.sauceLabel.toLowerCase();
  const veg = s.vegName.toLowerCase();
  const adj = s.twistAdj;
  const short = s.cuisineLabel.split(' ')[0].replace('/', '');
  const patterns = [
    `${adj} ${protein} with ${sauce}`,
    `${adj} ${protein}, ${sauce} & ${veg}`,
    `${short} ${adj} ${protein}`,
  ];
  const name = patterns[Math.floor(Math.random() * patterns.length)];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// ─────────────────────────── BREAKFAST ───────────────────────────
function generateBreakfast(opts) {
  const { exclude = {}, fridge = null, carbCeiling = CARB_CEILING.breakfast } = opts;
  const recentSig = new Set(exclude.signatures || []);
  const disliked = new Set(exclude.disliked || []);

  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const t = choice(BREAKFAST_TEMPLATES);
    let fillerPool = t.fillers.filter((id) => BY_ID[id]);
    if (fridge?.length) {
      const ff = fillerPool.filter((id) => fridge.includes(id));
      if (ff.length) fillerPool = ff;
    }
    // pick 1–2 distinct fillers
    const nFill = fillerPool.length > 1 && Math.random() > 0.4 ? 2 : 1;
    const fillers = [];
    while (fillers.length < nFill && fillerPool.length) {
      const f = choice(fillerPool);
      if (!fillers.includes(f)) fillers.push(f);
      if (fillers.length >= fillerPool.length) break;
    }
    const fats = (t.fats || []).filter((id) => BY_ID[id]);
    const fat = fats.length ? choice(fats) : null;
    const cuisine = choice(t.cuisines);
    const signature = `${t.id}|${fillers.slice().sort().join('+')}`;
    if (disliked.has(signature) && attempt < 32) continue;
    if (recentSig.has(signature) && attempt < 24) continue;

    const lines = [{ id: t.base, name: nameOf(t.base), grams: t.baseG || 120, role: 'base' }];
    if (fat) lines.push({ id: fat, name: nameOf(fat), grams: ingredient(fat).portion, role: 'fat' });
    if (t.kind === 'griddle') lines.push({ id: 'eggs', name: nameOf('eggs'), grams: 50, role: 'bind' });
    for (const id of fillers) lines.push({ id, name: nameOf(id), grams: breakfastFillerGrams(id), role: 'filler' });
    const totals = round(sumMacros(lines));
    const meal = assembleBreakfast({ t, fillers, fat, cuisine, signature, lines, totals });
    if (!best || meal.totals.netCarbs < best.totals.netCarbs) best = meal;
    if (totals.netCarbs <= carbCeiling) return meal;
  }
  best.overBudget = true;
  return best;
}

function breakfastFillerGrams(id) {
  const ing = ingredient(id);
  if (ing.cat === 'protein') return 50; // smoked salmon, steak as accents
  if (id === 'avocado') return 60;
  if (['feta', 'parmesan', 'cream-cheese', 'cheddar', 'mozzarella', 'ricotta'].includes(id)) return 30;
  if (ing.role === 'fruit') return 30; // berries
  if (ing.role === 'texture') return 15; // nuts, coconut flakes
  if (id === 'chia') return 15;
  if (id === 'almond-butter' || id === 'coconut-milk') return ing.portion;
  return Math.min(ing.portion, 60);
}

function assembleBreakfast({ t, fillers, fat, cuisine, signature, lines, totals }) {
  const C = CUISINES[cuisine];
  const fillerNames = fillers.map((id) => nameOf(id).replace(/\s*\(.*\)$/, '')).join(' & ');
  const templateName = `${C.label.split(' ')[0]} ${fillerNames.toLowerCase()} ${t.label.toLowerCase()}`.replace(/\s+/g, ' ').trim();
  return {
    id: uid(signature),
    mealType: 'breakfast',
    signature,
    templateName,
    slots: {
      template: t.id, templateLabel: t.label, kind: t.kind,
      cuisine, cuisineLabel: C.label,
      fat, fatName: fat ? nameOf(fat) : null,
      fillers, fillerNames,
    },
    safety: t.kind === 'egg' ? 'soft-ok-if-fresh' : null,
    lines, totals,
  };
}

// ──────────────────────────── DESSERT ────────────────────────────
function generateDessert(opts) {
  const { exclude = {}, carbCeiling = CARB_CEILING.dessert } = opts;
  const recentSig = new Set(exclude.signatures || []);
  const disliked = new Set(exclude.disliked || []);
  const byRole = BY_CAT.dessert.reduce((acc, i) => { (acc[i.role] ||= []).push(i); return acc; }, {});

  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const t = choice(DESSERT_TEMPLATES);
    // Fill each slot from a fixed id, a small choice set, or any ingredient of a role,
    // so the name (e.g. "chia pudding") always matches what's actually in the bowl.
    const picks = [];
    let hero = null;
    let ok = true;
    for (const slot of t.slots) {
      let ing = null;
      if (slot.fixed) ing = ingredient(slot.fixed);
      else if (slot.oneOf) ing = ingredient(choice(slot.oneOf));
      else if (slot.any) { const pool = byRole[slot.any]; if (pool?.length) ing = choice(pool); }
      if (!ing) { ok = false; break; }
      picks.push(ing);
      if (slot.hero) hero = ing;
    }
    if (!ok) continue;
    if (Math.random() > 0.5 && byRole.aroma) picks.push(choice(byRole.aroma)); // optional vanilla

    const signature = `${t.id}|${picks.map((p) => p.id).sort().join('+')}`;
    if (disliked.has(signature) && attempt < 32) continue;
    if (recentSig.has(signature) && attempt < 24) continue;

    const lines = picks.map((p) => ({ id: p.id, name: p.name, grams: p.portion, role: p.role || 'dessert' }));
    const totals = round(sumMacros(lines));
    const meal = assembleDessert({ t, hero, signature, lines, totals });
    if (!best || meal.totals.netCarbs < best.totals.netCarbs) best = meal;
    if (totals.netCarbs <= carbCeiling) return meal;
  }
  best.overBudget = true;
  return best;
}

function assembleDessert({ t, hero, signature, lines, totals }) {
  const heroName = hero ? hero.name.replace(/\s*\(.*\)$/, '') : null; // drop "(no sugar)" etc.
  return {
    id: uid(signature),
    mealType: 'dessert',
    signature,
    templateName: t.name({ name: heroName }),
    slots: { template: t.id, templateLabel: t.label, featureName: hero?.name },
    safety: null,
    lines, totals,
  };
}

const GENERATORS = { main: generateMain, breakfast: generateBreakfast, dessert: generateDessert };

/**
 * Generate `count` meals of `mealType`, unique within the batch and against
 * `exclude.signatures`. Accumulates each pick into the exclusion set so a
 * whole week comes out varied.
 */
export function generate(mealType, opts = {}) {
  const gen = GENERATORS[mealType];
  if (!gen) throw new Error(`Unknown meal type: ${mealType}`);
  const count = Math.max(1, Math.min(opts.count || 1, 14));
  const used = new Set(opts.exclude?.signatures || []);
  const usedProteins = [...(opts.exclude?.recentProteins || [])];
  const usedCuisines = [...(opts.exclude?.recentCuisines || [])];
  const out = [];

  for (let i = 0; i < count; i++) {
    const meal = gen({
      ...opts,
      exclude: { ...opts.exclude, signatures: [...used], recentProteins: usedProteins.slice(-4), recentCuisines: usedCuisines.slice(-3) },
    });
    out.push(meal);
    used.add(meal.signature);
    if (meal.slots.proteinId) usedProteins.push(meal.slots.proteinId);
    if (meal.slots.cuisine) usedCuisines.push(meal.slots.cuisine);
  }
  return out;
}
