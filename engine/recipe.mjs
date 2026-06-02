// The AI layer + a template fallback.
//
// Contract: the AI receives a meal that is ALREADY defined (ingredients, grams,
// computed net carbs) and does only creative work — name, instructions,
// substitutions, safety phrasing. It must not add ingredients or change carbs.
// If there is no API key (or the call fails), we fall back to template prose so
// the app is fully usable offline.

const ENDPOINT = 'https://api.anthropic.com/v1/messages';

export function safetyText(safety) {
  switch (safety) {
    case 'sear-rare-never-raw':
      return 'Duck: sear skin-side down and bring to medium-rare (~57–60°C / 135–140°F internal). Never serve duck raw.';
    case 'sashimi-only-if-sushi-grade':
      return 'Raw only if sushi/sashimi-grade and very fresh, kept cold. Otherwise cook through.';
    case 'sear-rare-or-sushi-grade':
      return 'Sear the outside and keep the centre rare, or eat raw only if sushi-grade. Otherwise cook through.';
    case 'tartare-ok-if-fresh':
      return 'Tartare only with very fresh, properly handled beef from a source you trust. When in doubt, cook it.';
    case 'cook-through':
      return 'Cook fully through — no pink in the centre.';
    case 'soft-ok-if-fresh':
      return 'Soft or runny yolks are fine with fresh eggs.';
    default:
      return null;
  }
}

function lineList(meal) {
  return meal.lines.map((l) => `- ${l.name}: ${l.grams} g (${l.role})`).join('\n');
}

const SYSTEM = `You are a keto chef. You will be given a meal that is ALREADY fully specified: exact ingredients, gram amounts, and a net-carb total that has been computed from a trusted database.

Your job is ONLY creative: give it an appealing name and clear cooking instructions.

Hard rules:
- Use ONLY the listed ingredients, plus salt, pepper, water, and heat. Do NOT introduce any new ingredient — especially nothing carby (no sugar, flour, starch, honey, breadcrumbs, etc.).
- Do NOT restate or change the net-carb number; it is fixed.
- Respect the food-safety note exactly if one is given.
- You may offer up to 2 optional swaps, but only between ingredients of the same kind that are also keto.
- Keep instructions tight and practical (home cook, one pan where possible).

Respond with ONLY a JSON object, no prose, no markdown fences:
{"name": string, "steps": string[], "substitutions": string[], "safetyNote": string|null}`;

// Fictional chef personas for Restaurant Mode, keyed loosely to cuisine.
export const PERSONAS = {
  french: { chef: 'Chef Aurélien', style: 'a Michelin-trained French chef with a love of butter and restraint', emoji: '🇫🇷' },
  italian: { chef: 'Chef Marco', style: 'a rustic-modern Italian chef who lets a few ingredients sing', emoji: '🇮🇹' },
  japanese: { chef: 'Chef Haru', style: 'a precise Japanese kappo chef obsessed with clean flavour', emoji: '🇯🇵' },
  levantine: { chef: 'Chef Dalia', style: 'a contemporary Levantine chef of bright herbs and char', emoji: '🌿' },
  greek: { chef: 'Chef Eleni', style: 'a sun-drenched Aegean chef of lemon, oil and fire', emoji: '🫒' },
  thai: { chef: 'Chef Anong', style: 'a Thai chef balancing heat, sour, salt and fat', emoji: '🌶️' },
  indian: { chef: 'Chef Ravi', style: 'an Indian chef of toasted spice and slow layering', emoji: '🍛' },
  mexican: { chef: 'Chef Mateo', style: 'a Mexican chef of lime, smoke and chilli', emoji: '🌮' },
  moroccan: { chef: 'Chef Yasmine', style: 'a Moroccan chef of warm spice and preserved brightness', emoji: '🧆' },
  american: { chef: 'Chef Quinn', style: 'a live-fire American chef chasing char and richness', emoji: '🔥' },
};

export function personaFor(meal) {
  return PERSONAS[meal.slots?.cuisine] || PERSONAS.french;
}

function chefSystem(persona) {
  return `You are ${persona.chef}, ${persona.style}. A diner has exactly the ingredients below and wants your signature dish made from them.

Hard rules (unbreakable):
- Use ONLY the listed ingredients, plus salt, pepper, water, and heat. Introduce NOTHING new — especially nothing carby.
- Do NOT restate or change the net-carb number; it is fixed.
- Respect any food-safety note exactly.

Make it feel like a restaurant plate: an evocative dish name, one elegant menu-style tagline, confident technique, and a short personal chef's note. Keep steps practical for a home cook.

Respond with ONLY a JSON object, no prose, no fences:
{"name": string, "tagline": string, "steps": string[], "substitutions": string[], "chefNote": string, "safetyNote": string|null}`;
}

function userPrompt(meal, opts = {}) {
  const slot = meal.slots;
  let ctx;
  if (meal.mealType === 'main') ctx = `Cuisine: ${slot.cuisineLabel}. Treatment: ${slot.twistChip}. Method: ${slot.methodLabel}. Sauce: ${slot.sauceLabel}. Finishing texture: ${slot.textureLabel}.`;
  else if (meal.mealType === 'breakfast') ctx = `Breakfast style: ${slot.templateLabel}, ${slot.cuisineLabel}.`;
  else if (meal.mealType === 'craving') ctx = `This is a KETO stand-in for "${meal.craving}". Keep it recognisably ${meal.craving.toLowerCase()}. Keto swap used: ${meal.swap} Serve it as a ${meal.format}.`;
  else ctx = `Dessert style: ${slot.templateLabel}.`;
  const safety = safetyText(meal.safety);
  return `Meal type: ${meal.mealType}
${ctx}
Net carbs (fixed): ${meal.totals.netCarbs} g. Calories ~${meal.totals.kcal}, fat ${meal.totals.fat} g, protein ${meal.totals.protein} g.
${safety ? `Food-safety note to honour: ${safety}\n` : ''}Ingredients and amounts:
${lineList(meal)}

Write the ${opts.style === 'restaurant' ? 'signature dish' : 'recipe'}.`;
}

function parseJSON(text) {
  const cleaned = text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object in model output');
  return JSON.parse(cleaned.slice(start, end + 1));
}

// ── provider abstraction ──
// Set ONE provider's key in .env.local; the active provider is auto-detected
// (or forced with LLM_PROVIDER). Gemini's free tier is the default recommendation.
export function activeProvider() {
  const p = (process.env.LLM_PROVIDER || '').toLowerCase();
  if (p) return p;
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return null;
}
function modelFor(provider) {
  if (provider === 'gemini') return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  if (provider === 'anthropic') return process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';
  if (provider === 'openai') return process.env.OPENAI_MODEL || 'llama-3.3-70b-versatile';
  return null;
}
export function llmInfo() {
  const provider = activeProvider();
  return provider ? { on: true, provider, model: modelFor(provider) } : { on: false, provider: null, model: null };
}

export async function callLLM({ system, user, maxTokens }) {
  const provider = activeProvider();
  if (provider === 'gemini') return callGemini({ system, user, maxTokens });
  if (provider === 'openai') return callOpenAICompat({ system, user, maxTokens });
  if (provider === 'anthropic') return callAnthropic({ system, user, maxTokens });
  return null;
}

async function callAnthropic({ system, user, maxTokens }) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: modelFor('anthropic'), max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return (data.content || []).map((b) => b.text || '').join('');
}

async function callGemini({ system, user, maxTokens }) {
  const model = modelFor('gemini');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: {
        maxOutputTokens: Math.max(maxTokens, 2048),
        temperature: 1,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 0 }, // 2.5 Flash thinks by default, which would eat the output budget
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
}

// Works with Groq, OpenRouter, and local Ollama/LM Studio (all OpenAI-compatible).
async function callOpenAICompat({ system, user, maxTokens }) {
  const base = process.env.OPENAI_BASE_URL || 'https://api.groq.com/openai/v1';
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY || 'ollama'}` },
    body: JSON.stringify({
      model: modelFor('openai'), max_tokens: maxTokens, temperature: 1,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

export async function aiRecipe(meal, opts = {}) {
  if (!activeProvider()) return null;
  const restaurant = opts.style === 'restaurant';
  const system = restaurant ? chefSystem(personaFor(meal)) : SYSTEM;
  const text = await callLLM({ system, user: userPrompt(meal, opts), maxTokens: 1000 });
  if (!text) return null;
  const r = parseJSON(text);
  return {
    name: r.name || meal.templateName,
    tagline: r.tagline || null,
    steps: Array.isArray(r.steps) ? r.steps : [],
    substitutions: Array.isArray(r.substitutions) ? r.substitutions : [],
    chefNote: r.chefNote || null,
    safetyNote: r.safetyNote ?? safetyText(meal.safety),
  };
}

const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

// Offline template recipe — coherent steps assembled from the slots.
export function templateRecipe(meal, opts = {}) {
  const s = meal.slots;
  const steps = [];
  if (meal.mealType === 'craving') {
    const byRole = meal.lines.reduce((acc, l) => { (acc[l.role] ||= []).push(l); return acc; }, {});
    steps.push(`Gather: ${meal.lines.map((l) => `${l.name.toLowerCase()} (${l.grams} g)`).join(', ')}.`);
    if (byRole.crust || byRole.base || byRole.batter || byRole.noodles || byRole.rice) steps.push(`Make the keto base — ${meal.swap.toLowerCase()}`);
    steps.push(`Assemble into a ${meal.format}, season, and finish.`);
  } else if (meal.mealType === 'main') {
    const veg = meal.lines.find((l) => l.role === 'veg');
    const fat = meal.lines.find((l) => l.role === 'fat');
    steps.push(`Pat the ${s.proteinName.toLowerCase()} dry and season with salt and pepper.`);
    const twistParts = meal.lines.filter((l) => l.role === 'twist').map((l) => l.name.toLowerCase());
    if (twistParts.length && s.twistVerb) steps.push(`${s.twistVerb.charAt(0).toUpperCase() + s.twistVerb.slice(1)} the ${s.proteinName.toLowerCase()} with ${joinList(twistParts)} — the ${s.twistChip}.`);
    steps.push(`${methodStep(s.method, s.proteinName, fat)}`);
    if (veg) steps.push(`Cook the ${veg.name.toLowerCase()} alongside or in the same pan until just tender.`);
    steps.push(`Make the ${s.sauceLabel.toLowerCase()}: combine ${sauceParts(meal)} and stir/blend to a sauce.`);
    steps.push(`Plate the ${s.proteinName.toLowerCase()} with the ${veg ? veg.name.toLowerCase() + ', ' : ''}spoon over the ${s.sauceLabel.toLowerCase()}, and finish with ${s.textureLabel}.`);
  } else if (meal.mealType === 'breakfast') {
    const fillers = meal.lines.filter((l) => l.role === 'filler').map((l) => l.name.toLowerCase());
    const base = meal.lines.find((l) => l.role === 'base');
    const fat = meal.lines.find((l) => l.role === 'fat');
    if (s.kind === 'cold') {
      steps.push(`Add the ${base?.name.toLowerCase()} to a bowl.`);
      if (fillers.length) steps.push(`Top with ${fillers.join(' and ')}.`);
      steps.push(`Serve — great made the night before.`);
    } else if (s.kind === 'griddle') {
      steps.push(`Whisk the ${base?.name.toLowerCase()} with the egg and a little sweetener into a batter.`);
      steps.push(`Griddle small rounds in the ${fat?.name.toLowerCase() || 'butter'} until set and golden.`);
      if (fillers.length) steps.push(`Top with ${fillers.join(' and ')}.`);
    } else {
      steps.push(`Beat the eggs with a pinch of salt.`);
      if (fat) steps.push(`Warm the ${fat.name.toLowerCase()} in a non-stick pan over medium-low heat.`);
      if (fillers.length) steps.push(`Add the ${fillers.join(' and ')} and warm through.`);
      steps.push(`Pour in the eggs and cook gently to your liking (${s.templateLabel.toLowerCase()}).`);
    }
  } else {
    steps.push(`Combine ${meal.lines.map((l) => l.name.toLowerCase()).join(', ')}.`);
    steps.push(`Sweeten to taste, chill if needed, and serve.`);
  }
  const restaurant = opts.style === 'restaurant';
  return {
    name: titleCase(meal.templateName),
    tagline: restaurant ? `${meal.slots?.cuisineLabel || "Chef's"} plate · ${meal.totals.netCarbs} g net` : null,
    steps,
    substitutions: [],
    chefNote: restaurant ? 'Add an Anthropic API key (.env.local) for the full chef write-up.' : null,
    safetyNote: safetyText(meal.safety),
  };
}

function methodStep(method, protein, fat) {
  const p = protein.toLowerCase();
  // Cream (or anything cream-based) is a sauce ingredient, not a fat you sear/roast in.
  const oil = fat && !/cream/i.test(fat.name) ? fat.name.toLowerCase() : null;
  const map = {
    'air-fry': `Air-fry the ${p} at 200°C until golden and cooked to target.`,
    roast: `Roast the ${p}${oil ? ` with a little ${oil}` : ''} until cooked to target.`,
    skillet: `Sear the ${p}${oil ? ` in the ${oil}` : ''} in a hot skillet, turning once, until browned and cooked to target.`,
    grill: `Grill the ${p} over high heat until charred and cooked to target.`,
    broil: `Broil the ${p} close to the element until browned and cooked to target.`,
    braise: `Brown the ${p}${oil ? ` in the ${oil}` : ''}, then braise low and slow until tender.`,
    'slow-cook': `Slow-cook the ${p} until fork-tender.`,
    'stir-fry': `Stir-fry the ${p}${oil ? ` in the ${oil}` : ''} over high heat until just cooked.`,
    poach: `Gently poach the ${p} until just cooked.`,
    steam: `Steam the ${p} until just cooked.`,
    'raw-cured': `Slice the ${p} thinly and serve raw, crudo/tartare style — only if it is sushi-grade and very fresh.`,
  };
  return map[method] || `Cook the ${p}${oil ? ` in the ${oil}` : ''} to target.`;
}

function sauceParts(meal) {
  return meal.lines.filter((l) => l.role === 'sauce').map((l) => l.name.toLowerCase()).join(', ') || 'the sauce ingredients';
}

function joinList(a) {
  return a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] || '';
}
