// AI-compose ("✨ Surprise me"): the AI invents a main's composition, but ONLY
// from a legal keto pantry. The engine then validates every id against the DB
// (dropping anything invented) and computes the carbs itself — so the result is
// creative AND keto-true, with honest macros.

import { BY_ID, BY_CAT, ingredient } from '../data/ingredients.mjs';
import { METHODS } from '../data/profiles.mjs';
import { sumMacros, round, netCarbPer100 } from './netcarbs.mjs';
import { callLLM, activeProvider } from './recipe.mjs';

const CEILING = 10;
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const clampG = (g) => Math.max(1, Math.min(Math.round(Number(g) || 0), 400));
const nc100 = (i) => Math.round(netCarbPer100(i.per100) * 10) / 10;
const roleFor = (id) => {
  const c = BY_ID[id]?.cat;
  return c === 'protein' ? 'protein' : c === 'veg' ? 'veg' : c === 'fat' ? 'fat' : 'flavor';
};

// Only veg / fats / flavorings — the protein is fixed and supplied separately,
// so the AI can't swap in another protein or anything off-plan.
function pantryList() {
  const groups = { vegetables: 'veg', fats: 'fat', flavorings: 'flavor' };
  return Object.entries(groups)
    .map(([label, cat]) => `\n${label}:\n` + BY_CAT[cat].map((i) => `  ${i.id} — ${i.name} — ${nc100(i)}g/100g`).join('\n'))
    .join('');
}

const SYSTEM = `You are an inventive keto chef. Compose ONE creative, crave-worthy main dish.

Rules (unbreakable):
- Use ONLY ingredient IDs from the PANTRY given. Never invent an ID or an ingredient.
- The protein is fixed; build an unexpected-but-cohesive dish around it (a treatment/technique, 1–3 vegetables, a fat, aromatics/sauce).
- Keep total net carbs under the budget (each pantry item shows net carbs per 100g; you choose the grams).
- Be genuinely creative — not the obvious pairing.
- Every ingredient you mention in the name or steps MUST appear in the "ingredients" array with grams (don't reference spices/herbs/sides you didn't list).

Respond with ONLY a JSON object, no prose, no fences:
{"name": string, "method": string, "ingredients": [{"id": string, "grams": number}], "steps": string[], "twist": string}
- method is one of: grill, roast, skillet, braise, slow-cook, stir-fry, broil, poach, steam.
- ingredients MUST include the fixed protein id plus 3–6 others, all pantry IDs.
- twist: one sentence on what makes it special.`;

function userPrompt(protein, ceiling) {
  return `Fixed protein: ${protein.id} (${protein.name}, ${nc100(protein)}g net/100g, use ~${protein.portion}g).
Net-carb budget: under ${ceiling} g total.
PANTRY (id — name — net carbs per 100g):${pantryList()}

Compose the dish now.`;
}

function parseJSON(text) {
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s === -1 || e === -1) throw new Error('No JSON object in model output');
  return JSON.parse(text.slice(s, e + 1));
}

export async function aiCompose(meal, opts = {}) {
  if (!activeProvider()) throw new Error('AI provider not configured');
  const proteinId = meal?.slots?.proteinId;
  const protein = proteinId && BY_ID[proteinId] ? BY_ID[proteinId] : null;
  if (!protein) throw new Error('No protein to compose around');
  const ceiling = opts.carbCeiling || CEILING;

  const text = await callLLM({ system: SYSTEM, user: userPrompt(protein, ceiling), maxTokens: 1200 });
  if (!text) throw new Error('Empty model output');
  const r = parseJSON(text);

  // keto guardrail: keep only real DB ids, clamp grams, ensure the protein, de-dupe
  let picks = (Array.isArray(r.ingredients) ? r.ingredients : [])
    .filter((x) => x && BY_ID[x.id])
    .map((x) => ({ id: x.id, grams: clampG(x.grams) }));
  if (!picks.some((p) => p.id === protein.id)) picks.unshift({ id: protein.id, grams: protein.portion });
  const seen = new Set();
  picks = picks.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));

  let lines = picks.map((p) => ({ id: p.id, name: ingredient(p.id).name, grams: p.grams, role: roleFor(p.id) }));
  let totals = round(sumMacros(lines));
  // trim the highest-carb non-protein item until within budget (keep ≥1 side)
  while (totals.netCarbs > ceiling) {
    const cand = lines.map((l, i) => ({ i, role: l.role, nc: sumMacros([l]).netCarbs })).filter((c) => c.role !== 'protein');
    if (cand.length <= 1) break;
    lines.splice(cand.reduce((a, b) => (b.nc > a.nc ? b : a)).i, 1);
    totals = round(sumMacros(lines));
  }

  const method = (r.method || '').toLowerCase();
  const methodLabel = METHODS[method]?.label || cap(r.method) || "Chef's";
  const name = String(r.name || `${protein.name} — chef's surprise`);
  const highlights = lines.filter((l) => l.role !== 'protein').slice(0, 3).map((l) => l.name);

  return {
    id: `compose:${protein.id}:${Math.random().toString(36).slice(2, 7)}`,
    mealType: 'main',
    composed: true,
    signature: `compose:${protein.id}:${name}`,
    templateName: name,
    slots: { proteinId: protein.id, proteinName: protein.name, method, methodLabel, composed: true, highlights },
    safety: protein.safety,
    recipe: {
      name,
      tagline: r.twist || null,
      steps: Array.isArray(r.steps) ? r.steps : [],
      substitutions: [],
      chefNote: null,
      __source: 'ai',
    },
    lines,
    totals,
    overBudget: totals.netCarbs > ceiling,
  };
}
