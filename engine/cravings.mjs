// Craving Translator engine: fills a craving template from the library and
// computes honest macros. Same guarantee as everything else — only real
// ingredients, carbs from the DB.

import { ingredient } from '../data/ingredients.mjs';
import { CRAVING_TEMPLATES, cravingTemplate, matchCraving } from '../data/cravings.mjs';
import { sumMacros, round } from './netcarbs.mjs';

const choice = (a) => a[Math.floor(Math.random() * a.length)];
const clean = (s) => s.replace(/\s*\(.*\)$/, '');

export function listCravings() {
  return CRAVING_TEMPLATES.map((t) => ({ id: t.id, craving: t.craving, icon: t.icon }));
}

/** Resolve one component to a concrete line item (or null if an optional one is skipped). */
function resolve(c) {
  if (c.optional && Math.random() < 0.5) return null;
  const id = c.id || choice(c.oneOf);
  return { id, name: ingredient(id).name, grams: c.g, role: c.as || 'part', hero: !!c.hero };
}

/** Generate a keto version of a craving by template id OR free text ("a burger"). */
export function generateCraving(idOrText) {
  const t = cravingTemplate(idOrText) || matchCraving(idOrText);
  if (!t) return null;

  let hero = null;
  const lines = [];
  for (const c of t.components) {
    const r = resolve(c);
    if (!r) continue;
    lines.push({ id: r.id, name: r.name, grams: r.grams, role: r.role });
    if (r.hero) hero = r;
  }
  const totals = round(sumMacros(lines));
  const heroName = hero ? clean(ingredient(hero.id).name) : null;
  const signature = `craving:${t.id}|${lines.map((l) => l.id).sort().join('+')}`;

  return {
    id: `${signature}#${Math.random().toString(36).slice(2, 7)}`,
    mealType: 'craving',
    cravingId: t.id,
    craving: t.craving,
    icon: t.icon,
    format: t.format,
    swap: t.swap,
    signature,
    templateName: t.name(heroName),
    slots: { craving: t.craving, format: t.format, heroName, swap: t.swap },
    safety: t.safety || null,
    lines,
    totals,
  };
}
