// Sauces: a curated library + AI-invented keto sauces. Same guardrail as
// everything else — the AI may only use pantry (flavor/fat) ids, and the engine
// validates them and computes the carbs.

import { BY_ID, BY_CAT, ingredient } from '../data/ingredients.mjs';
import { SAUCES } from '../data/profiles.mjs';
import { sumMacros, round, netCarbPer100 } from './netcarbs.mjs';
import { callLLM, activeProvider } from './recipe.mjs';

const clampG = (g) => Math.max(1, Math.min(Math.round(Number(g) || 0), 150));
const nc100 = (i) => Math.round(netCarbPer100(i.per100) * 10) / 10;

// The curated, always-available library (with computed net carbs per batch).
export function listSauces() {
  return Object.entries(SAUCES).map(([id, s]) => {
    const lines = s.parts.map(([pid, g]) => ({ id: pid, name: ingredient(pid).name, grams: g }));
    return { id, name: s.label, ingredients: lines.map((l) => l.name), netCarbs: round(sumMacros(lines)).netCarbs };
  });
}

const pantry = () => [...BY_CAT.flavor, ...BY_CAT.fat].map((i) => `  ${i.id} — ${i.name} — ${nc100(i)}g/100g`).join('\n');

const SYSTEM = `You are an inventive keto chef who specialises in sauces, dressings, and condiments.

Invent ONE keto sauce/condiment.
Rules (unbreakable):
- Use ONLY ingredient IDs from the PANTRY. Never invent an ID or an ingredient.
- Keep it low-carb (it's a sauce — small amounts).
- Make it genuinely interesting and cohesive — a sauce that adds real variety.
- Every ingredient you mention in the steps MUST appear in the "ingredients" array with grams (don't reference oil, herbs, or spices you didn't list).

Respond with ONLY a JSON object, no prose, no fences:
{"name": string, "description": string, "ingredients": [{"id": string, "grams": number}], "steps": string[], "pairsWith": string}
- ingredients: 3–6 pantry IDs with grams for ~2 servings.
- description: one enticing sentence. pairsWith: proteins or dishes it suits.`;

function userPrompt(style) {
  const ask = style ? `Style / request: ${style}.` : 'Surprise me with something creative and unexpected.';
  return `${ask}\nPANTRY (id — name — net carbs per 100g):\n${pantry()}\n\nInvent the sauce now.`;
}

function parseJSON(text) {
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s === -1 || e === -1) throw new Error('No JSON object in model output');
  return JSON.parse(text.slice(s, e + 1));
}

export async function aiSauce({ style } = {}) {
  if (!activeProvider()) throw new Error('AI provider not configured');
  const text = await callLLM({ system: SYSTEM, user: userPrompt(style), maxTokens: 900 });
  if (!text) throw new Error('Empty model output');
  const r = parseJSON(text);

  // guardrail: keep only real DB ids, clamp grams, de-dupe
  let picks = (Array.isArray(r.ingredients) ? r.ingredients : [])
    .filter((x) => x && BY_ID[x.id])
    .map((x) => ({ id: x.id, grams: clampG(x.grams) }));
  const seen = new Set();
  picks = picks.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  if (!picks.length) throw new Error('No valid ingredients in sauce');

  const lines = picks.map((p) => ({ id: p.id, name: ingredient(p.id).name, grams: p.grams, role: 'sauce' }));
  const totals = round(sumMacros(lines));
  const name = String(r.name || 'Keto sauce');

  return {
    id: `sauce:${Math.random().toString(36).slice(2, 7)}`,
    mealType: 'sauce',
    style: style || '',
    signature: `sauce:${name}`,
    templateName: name,
    slots: { description: r.description || '', pairsWith: r.pairsWith || '', highlights: lines.map((l) => l.name).slice(0, 4) },
    safety: null,
    recipe: {
      name,
      tagline: r.description || null,
      steps: Array.isArray(r.steps) ? r.steps : [],
      substitutions: [],
      chefNote: r.pairsWith ? `Pairs with ${r.pairsWith}` : null,
      __source: 'ai',
    },
    lines,
    totals,
  };
}
