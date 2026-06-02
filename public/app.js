// Keto Variation Engine — frontend. Vanilla JS, no build.
// The server owns the keto truth + carb math; this is a thin client that
// renders meals, remembers what you've eaten (for anti-repetition), and keeps
// your favorites / ratings / fridge / shopping list in localStorage.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DAILY_BUDGET = 20;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── api ──
async function postJSON(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}
async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}

// ── persistence ──
const SKEY = 'keto.v1';
const store = Object.assign(
  { history: [], favorites: [], liked: [], disliked: [], fridge: [], shopping: [], recipeCache: {} },
  JSON.parse(localStorage.getItem(SKEY) || '{}')
);
const save = () => localStorage.setItem(SKEY, JSON.stringify(store));

function exclusion(extra = []) {
  const signatures = [...new Set([...store.history.map((h) => h.signature), ...extra])].slice(-40);
  return {
    signatures,
    disliked: store.disliked,
    recentProteins: store.history.map((h) => h.proteinId).filter(Boolean).slice(-5),
    recentCuisines: store.history.map((h) => h.cuisine).filter(Boolean).slice(-4),
  };
}
function remember(meal) {
  store.history.push({ signature: meal.signature, proteinId: meal.slots.proteinId, cuisine: meal.slots.cuisine });
  store.history = store.history.slice(-60);
  save();
}

// ── in-memory state ──
const registry = new Map(); // meal.id -> meal
let view = 'today';
const today = { breakfast: null, main: null, dessert: null };
let week = null;
let ingredients = null;
let cravingList = null;
let cravingMeal = null;
let restaurantDish = null;
let aiOn = false;
let sauceResult = null;
let saucesLib = null;

const reg = (m) => { if (m) registry.set(m.id, m); return m; };
const isFav = (m) => store.favorites.some((f) => f.id === m.id || f.signature === m.signature);
const rated = (sig) => (store.liked.includes(sig) ? 'up' : store.disliked.includes(sig) ? 'down' : null);

async function genMeals(mealType, count, { fridge = null, extra = [] } = {}) {
  const { meals } = await postJSON('/api/meals', { mealType, count, exclude: exclusion(extra), fridge });
  meals.forEach((m) => { reg(m); remember(m); });
  return meals;
}

// ── card rendering ──
function macrosHTML(m, overBudget = false) {
  return `<div class="macros">
    <span class="net ${overBudget ? 'warn' : ''}">${m.totals.netCarbs}<small> g net</small></span>
    <span class="m"><b>${m.totals.kcal}</b> kcal</span>
    <span class="m"><b>${m.totals.fat}</b>g fat</span>
    <span class="m"><b>${m.totals.protein}</b>g protein</span>
  </div>`;
}
function chipsHTML(m) {
  const s = m.slots;
  const tags = [];
  if (m.mealType === 'sauce') tags.push('🫗 sauce', ...(s.highlights || []));
  else if (m.composed) tags.push('✨ AI-composed', s.methodLabel, ...(s.highlights || []));
  else if (m.mealType === 'main') tags.push(s.cuisineLabel, s.twistChip, s.methodLabel, s.sauceLabel, s.vegName, s.textureLabel);
  else if (m.mealType === 'breakfast') tags.push(s.cuisineLabel, s.templateLabel, ...(s.fillerNames ? [s.fillerNames] : []));
  else if (m.mealType === 'craving') tags.push(`${m.icon || ''} ${m.craving}`.trim(), m.format, s.heroName);
  else tags.push(s.templateLabel, s.featureName);
  return `<div class="chips">${tags.filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`;
}
function ratingHTML(m) {
  const r = rated(m.signature);
  return `<button class="icon-btn up ${r === 'up' ? 'on' : ''}" data-act="rate-up" data-id="${m.id}" title="More like this">👍</button>
          <button class="icon-btn down ${r === 'down' ? 'on' : ''}" data-act="rate-down" data-id="${m.id}" title="Less like this">👎</button>`;
}
function cardHTML(m, { slot = null, openRecipe = false } = {}) {
  reg(m);
  const name = m.recipe?.name || titleCase(m.templateName);
  const over = m.totals.netCarbs > 12;
  const safety = m.safety && SAFETY[m.safety] ? `<div class="safety">⚠ ${esc(SAFETY[m.safety])}</div>` : '';
  const swap = m.mealType === 'craving' && m.swap ? `<div class="swap">↔ ${esc(m.swap)}</div>` : '';
  const slotAttr = slot ? `data-slot="${slot}"` : '';
  return `<div class="card" data-card="${m.id}" ${slotAttr}>
    <h3>${esc(name)}</h3>
    ${chipsHTML(m)}
    ${macrosHTML(m, over)}
    ${swap}
    ${safety}
    <div class="card-actions">
      <button class="icon-btn" data-act="reroll" data-id="${m.id}" title="Different idea">↻ Reroll</button>
      ${aiOn && m.mealType === 'main' ? `<button class="icon-btn" data-act="surprise" data-id="${m.id}" title="Let the AI invent a dish from keto-legal ingredients">✨ Surprise</button>` : ''}
      <button class="icon-btn" data-act="recipe" data-id="${m.id}">▾ Recipe</button>
      <button class="icon-btn ${isFav(m) ? 'on' : ''}" data-act="fav" data-id="${m.id}">${isFav(m) ? '★ Saved' : '☆ Save'}</button>
      ${ratingHTML(m)}
      <button class="icon-btn" data-act="shop" data-id="${m.id}" title="Add ingredients to shopping list">🛒 Add</button>
    </div>
    <div class="recipe ${(openRecipe || m.composed || m.mealType === 'sauce') && m.recipe ? 'open' : ''}" data-recipe="${m.id}">${m.recipe ? recipeHTML(m.recipe) : ''}</div>
  </div>`;
}
function recipeHTML(r) {
  return `<span class="src">${r.__source === 'ai' ? 'AI recipe' : 'offline recipe'}</span>
    <strong>${esc(r.name)}</strong>
    ${r.tagline ? `<div class="r-tagline">“${esc(r.tagline)}”</div>` : ''}
    <ol>${(r.steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${r.chefNote ? `<div class="chef-note">👨‍🍳 ${esc(r.chefNote)}</div>` : ''}
    ${r.substitutions?.length ? `<div class="subs"><b>Swaps:</b><ul>${r.substitutions.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
    ${r.safetyNote ? `<div class="subs">⚠ ${esc(r.safetyNote)}</div>` : ''}`;
}

const SAFETY = {
  'sear-rare-never-raw': 'Duck — sear to medium-rare, never serve raw.',
  'sashimi-only-if-sushi-grade': 'Raw only if sushi-grade & very fresh; otherwise cook through.',
  'sear-rare-or-sushi-grade': 'Sear rare or eat raw only if sushi-grade; otherwise cook through.',
  'tartare-ok-if-fresh': 'Tartare only with very fresh, trusted beef.',
  'cook-through': 'Cook fully through.',
};
const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

// ── views ──
function setView(v) {
  view = v;
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === v));
  render();
}
function render() {
  const el = $('#view');
  if (view === 'today') el.innerHTML = renderToday();
  else if (view === 'week') el.innerHTML = renderWeek();
  else if (view === 'cravings') el.innerHTML = renderCravings();
  else if (view === 'restaurant') el.innerHTML = renderRestaurant();
  else if (view === 'sauces') el.innerHTML = renderSauces();
  else if (view === 'fridge') el.innerHTML = renderFridge();
  else if (view === 'favorites') el.innerHTML = renderFavorites();
  else if (view === 'shopping') el.innerHTML = renderShopping();
}

function dailyTotal() {
  return ['breakfast', 'main', 'dessert'].reduce((s, k) => s + (today[k]?.totals.netCarbs || 0), 0);
}
function renderToday() {
  const any = today.breakfast || today.main || today.dessert;
  const total = Math.round(dailyTotal() * 10) / 10;
  const over = total > DAILY_BUDGET;
  const head = `<div class="row-actions">
    <button class="btn" data-act="gen-today">${any ? '↻ New day' : 'Generate today'}</button>
    ${any ? `<span class="day-total ${over ? 'over' : ''}">Day total · <b>${total} g</b> net / ${DAILY_BUDGET} g</span>` : '<span class="day-total">breakfast · main · optional dessert</span>'}
  </div>`;
  if (!any) return head + `<div class="card empty">Tap <b>&nbsp;Generate today&nbsp;</b> for a fresh, non-repeating keto day.</div>`;
  const col = (label, slot) => `<div><p class="slot-label">${label}</p>${today[slot] ? cardHTML(today[slot], { slot }) : `<div class="card empty" data-slot="${slot}"><button class="btn ghost" data-act="gen-slot" data-slot="${slot}">Generate ${label.toLowerCase()}</button></div>`}</div>`;
  return head + `<div class="grid cols-3">${col('Breakfast', 'breakfast')}${col('Main', 'main')}${col('Dessert', 'dessert')}</div>`;
}

function renderWeek() {
  const head = `<div class="row-actions">
    <button class="btn" data-act="gen-week">${week ? '↻ New week' : 'Generate week'}</button>
    ${week ? `<button class="btn ghost" data-act="shop-week">🛒 Add whole week</button>` : '<span class="day-total">7 days · breakfast + main each</span>'}
  </div>`;
  if (!week) return head + `<div class="card empty">A whole week of varied breakfasts and mains, none repeating.</div>`;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return head + week.map((d, i) => {
    const t = Math.round((d.breakfast.totals.netCarbs + d.main.totals.netCarbs) * 10) / 10;
    const mini = (m) => `<div class="card compact" data-card="${reg(m).id}">
        <div><div class="nm">${esc(m.recipe?.name || titleCase(m.templateName))}</div></div>
        <div class="mini"><span class="nc">${m.totals.netCarbs}g</span>
          <button class="icon-btn" data-act="reroll" data-id="${m.id}" title="Reroll">↻</button>
          <button class="icon-btn" data-act="recipe" data-id="${m.id}" title="Recipe">▾</button>
          <button class="icon-btn ${isFav(m) ? 'on' : ''}" data-act="fav" data-id="${m.id}" title="Save">${isFav(m) ? '★' : '☆'}</button>
        </div></div><div class="recipe" data-recipe="${m.id}">${m.recipe ? recipeHTML(m.recipe) : ''}</div>`;
    return `<div class="week-day"><h3>${days[i]} · <span class="day-total ${t > DAILY_BUDGET ? 'over' : ''}"><b>${t} g</b> net</span></h3>${mini(d.breakfast)}${mini(d.main)}</div>`;
  }).join('');
}

function renderCravings() {
  const chips = (cravingList || []).map((c) => `<button class="craving-chip" data-act="craving" data-id="${c.id}">${c.icon} ${esc(c.craving)}</button>`).join('');
  const head = `<div class="row-actions">
      <input class="search" id="craving-input" placeholder="I'm craving… (pizza, shawarma, ramen)" />
      <button class="btn" data-act="craving-text">Translate</button>
    </div>
    <p class="slot-label">Or pick one — each becomes a keto version, carb-counted</p>
    <div class="craving-grid">${chips}</div>`;
  const result = cravingMeal
    ? `<p class="slot-label" style="margin-top:20px">Your keto ${esc(cravingMeal.craving.toLowerCase())}</p><div class="grid cols-3">${cardHTML(cravingMeal)}</div>`
    : '';
  return head + result;
}

function renderRestaurant() {
  const head = `<div class="row-actions">
      <button class="btn" data-act="gen-restaurant">${restaurantDish ? '↻ Another signature dish' : 'Plate a signature dish'}</button>
      <span class="day-total">a chef composes a keto plate from the library — premium cut, in budget</span>
    </div>`;
  if (!restaurantDish) return head + `<div class="card empty">Tap for a chef's signature keto plate — named, composed, and written up. (Add your API key for the full chef voice.)</div>`;
  return head + `<div class="menu-wrap">${cardHTML(restaurantDish, { openRecipe: true })}</div>`;
}

function renderSauces() {
  const styles = ['Creamy', 'Spicy', 'Herby', 'Tangy', 'Garlicky', 'Nutty', 'Umami', 'Fresh'];
  const head = `<div class="row-actions">
      <input class="search" id="sauce-input" placeholder="Describe a sauce… (e.g. smoky chipotle-lime)" />
      <button class="btn" data-act="sauce-text" ${aiOn ? '' : 'disabled'}>Invent</button>
      ${aiOn ? '<button class="btn ghost" data-act="sauce-surprise">✨ Surprise me</button>' : '<span class="day-total">add an API key to invent new sauces</span>'}
    </div>
    ${aiOn ? `<p class="slot-label">Or pick a style</p><div class="craving-grid">${styles.map((s) => `<button class="craving-chip" data-act="sauce-style" data-style="${s}">${s}</button>`).join('')}</div>` : ''}`;
  const result = sauceResult ? `<p class="slot-label" style="margin-top:20px">Your sauce</p><div class="grid cols-3">${cardHTML(sauceResult)}</div>` : '';
  const lib = saucesLib?.length
    ? `<p class="slot-label" style="margin-top:22px">From the library</p>${saucesLib.map((s) => `<div class="card compact"><div><div class="nm">${esc(s.name)}</div><div style="color:var(--muted);font-size:12px">${esc(s.ingredients.join(', '))}</div></div><span class="nc">${s.netCarbs}g net</span></div>`).join('')}`
    : '';
  return head + result + lib;
}

function renderFridge() {
  if (!ingredients) return `<div class="empty-note">Loading ingredients…</div>`;
  const head = `<div class="row-actions">
    <button class="btn" data-act="gen-fridge">Suggest 3 mains from these</button>
    <button class="btn ghost" data-act="clear-fridge">Clear</button>
    <span class="day-total">${store.fridge.length} selected · pantry staples (oils, spices) assumed on hand</span>
  </div><input class="search" id="fridge-search" placeholder="Filter ingredients…" />`;
  const block = (cat, label) => {
    const items = ingredients.categories[cat] || [];
    return `<div class="cat-block" data-cat="${cat}"><h4>${label}</h4><div class="picker">${items.map((i) => `
      <label class="pick ${store.fridge.includes(i.id) ? 'sel' : ''}" data-name="${esc(i.name.toLowerCase())}">
        <input type="checkbox" data-act="fridge-toggle" data-id="${i.id}" ${store.fridge.includes(i.id) ? 'checked' : ''}/>
        <span>${esc(i.name)}</span><span class="nc">${i.netCarbs}g</span>
      </label>`).join('')}</div></div>`;
  };
  const results = $('#fridge-results') ? '' : '';
  return head + `<div id="fridge-results"></div>` + block('protein', 'Proteins') + block('veg', 'Vegetables') + results;
}

function renderFavorites() {
  if (!store.favorites.length) return `<div class="empty-note">No favorites yet. Tap ☆ on any meal you love — it'll be saved here and the engine learns your taste.</div>`;
  return `<div class="grid cols-3">${store.favorites.map((m) => cardHTML(m)).join('')}</div>`;
}

function aggregateShopping() {
  const map = new Map();
  for (const line of store.shopping) {
    const cur = map.get(line.id) || { name: line.name, grams: 0 };
    cur.grams += line.grams;
    map.set(line.id, cur);
  }
  return [...map.values()].map((x) => ({ ...x, grams: Math.round(x.grams) })).sort((a, b) => a.name.localeCompare(b.name));
}
function renderShopping() {
  const items = aggregateShopping();
  const head = `<div class="row-actions">
    <button class="btn" data-act="copy-shop" ${items.length ? '' : 'disabled'}>Copy list</button>
    <button class="btn ghost" data-act="clear-shop" ${items.length ? '' : 'disabled'}>Clear</button>
    <span class="day-total">${items.length} ingredients</span>
  </div>`;
  if (!items.length) return head + `<div class="empty-note">Add meals to your shopping list with the 🛒 button.</div>`;
  return head + `<div class="card">${items.map((i) => `<div class="shop-line"><span>${esc(i.name)}</span><span class="g">${i.grams} g</span></div>`).join('')}</div>`;
}

// ── actions ──
async function handleAction(act, id, el) {
  const meal = id ? registry.get(id) : null;
  if (act === 'gen-today') { busy(el); today.breakfast = (await genMeals('breakfast', 1))[0]; today.main = (await genMeals('main', 1))[0]; today.dessert = (await genMeals('dessert', 1))[0]; render(); }
  else if (act === 'gen-slot') { const slot = el.dataset.slot; busy(el); today[slot] = (await genMeals(slot, 1))[0]; render(); }
  else if (act === 'gen-week') { busy(el); await buildWeek(); render(); }
  else if (act === 'gen-fridge') { const done = busy(el); try { await fridgeSuggest(); } finally { done(); } }
  else if (act === 'craving') { await pickCraving(id); }
  else if (act === 'craving-text') { await cravingFromText(); }
  else if (act === 'gen-restaurant') { const done = busy(el); try { await makeRestaurant(); } finally { done(); } }
  else if (act === 'sauce-text') { await inventSauce($('#sauce-input')?.value.trim(), el); }
  else if (act === 'sauce-style') { await inventSauce(el.dataset.style, el); }
  else if (act === 'sauce-surprise') { await inventSauce('', el); }
  else if (act === 'clear-fridge') { store.fridge = []; save(); render(); }
  else if (act === 'fridge-toggle') { toggleFridge(id); }
  else if (act === 'reroll') await reroll(meal, el);
  else if (act === 'surprise') await surprise(meal, el);
  else if (act === 'recipe') await toggleRecipe(meal);
  else if (act === 'fav') toggleFav(meal);
  else if (act === 'rate-up') rate(meal, 'up');
  else if (act === 'rate-down') rate(meal, 'down');
  else if (act === 'shop') addToShop([meal]);
  else if (act === 'shop-week') addToShop(week.flatMap((d) => [d.breakfast, d.main]));
  else if (act === 'copy-shop') copyShop();
  else if (act === 'clear-shop') { store.shopping = []; save(); render(); }
}

function busy(el) {
  if (el?.tagName !== 'BUTTON') return () => {};
  const txt = el.textContent;
  el.disabled = true;
  el.textContent = '…';
  return () => { el.disabled = false; el.textContent = txt; }; // restore (for paths that don't re-render)
}

async function reroll(meal, el) {
  if (!meal) return;
  let fresh;
  if (meal.mealType === 'sauce') {
    const { sauce } = await postJSON('/api/sauce', { style: meal.style || '' });
    if (!sauce) { toast('Reroll failed'); return; }
    fresh = reg(sauce);
  } else if (meal.mealType === 'craving') {
    fresh = reg((await postJSON('/api/craving', { craving: meal.cravingId })).meal);
  } else if (meal.__restaurant) {
    fresh = await buildRestaurantDish();
  } else {
    fresh = (await genMeals(meal.mealType, 1, { fridge: meal.__fridge || null, extra: [meal.signature] }))[0];
    fresh.__fridge = meal.__fridge;
  }
  // replace wherever it lives
  for (const k of ['breakfast', 'main', 'dessert']) if (today[k]?.id === meal.id) today[k] = fresh;
  if (week) for (const d of week) for (const k of ['breakfast', 'main']) if (d[k]?.id === meal.id) d[k] = fresh;
  if (cravingMeal?.id === meal.id) cravingMeal = fresh;
  if (restaurantDish?.id === meal.id) restaurantDish = fresh;
  if (sauceResult?.id === meal.id) sauceResult = fresh;
  render();
}

async function surprise(meal, el) {
  if (!meal) return;
  const done = busy(el);
  try {
    const { meal: composed, error } = await postJSON('/api/compose', { meal });
    if (!composed) { toast(error ? `Surprise failed: ${error.slice(0, 70)}` : 'Surprise failed'); done(); return; }
    reg(composed);
    for (const k of ['breakfast', 'main', 'dessert']) if (today[k]?.id === meal.id) today[k] = composed;
    if (week) for (const d of week) for (const k of ['breakfast', 'main']) if (d[k]?.id === meal.id) d[k] = composed;
    if (cravingMeal?.id === meal.id) cravingMeal = composed;
    if (restaurantDish?.id === meal.id) restaurantDish = composed;
    render();
  } catch {
    toast('Surprise failed');
    done();
  }
}

async function toggleRecipe(meal) {
  if (!meal) return;
  const panel = $(`[data-recipe="${meal.id}"]`);
  if (!panel) return;
  if (panel.classList.contains('open')) { panel.classList.remove('open'); return; }
  panel.classList.add('open');
  if (meal.recipe) { panel.innerHTML = recipeHTML(meal.recipe); return; }
  if (store.recipeCache[meal.signature]) { meal.recipe = store.recipeCache[meal.signature]; panel.innerHTML = recipeHTML(meal.recipe); return; }
  panel.innerHTML = `<span class="loading">Writing recipe…</span>`;
  try {
    const { recipe, source } = await postJSON('/api/recipe', { meal });
    recipe.__source = source;
    meal.recipe = recipe;
    store.recipeCache[meal.signature] = recipe;
    save();
    panel.innerHTML = recipeHTML(recipe);
  } catch (e) {
    panel.innerHTML = `<span class="loading">Couldn't load recipe (${esc(e.message)}).</span>`;
  }
}

function toggleFav(meal) {
  if (!meal) return;
  const i = store.favorites.findIndex((f) => f.id === meal.id || f.signature === meal.signature);
  if (i > -1) { store.favorites.splice(i, 1); toast('Removed from favorites'); }
  else { store.favorites.push(meal); toast('Saved to favorites'); }
  save();
  render();
}
function rate(meal, dir) {
  if (!meal) return;
  const sig = meal.signature;
  store.liked = store.liked.filter((s) => s !== sig);
  store.disliked = store.disliked.filter((s) => s !== sig);
  const had = rated(sig);
  if (dir === 'up' && had !== 'up') store.liked.push(sig);
  if (dir === 'down' && had !== 'down') store.disliked.push(sig);
  save();
  toast(dir === 'down' ? "Noted — you'll see less of this" : 'Noted — more like this');
  render();
}

function toggleFridge(id) {
  const i = store.fridge.indexOf(id);
  if (i > -1) store.fridge.splice(i, 1); else store.fridge.push(id);
  save();
  // light DOM update so the search field doesn't reset
  const pick = $(`[data-id="${id}"]`)?.closest('.pick');
  if (pick) pick.classList.toggle('sel', store.fridge.includes(id));
  const note = $('.row-actions .day-total');
  if (note) note.textContent = `${store.fridge.length} selected · pantry staples (oils, spices) assumed on hand`;
}
async function fridgeSuggest() {
  const fridge = store.fridge.length ? store.fridge : null;
  const meals = await genMeals('main', 3, { fridge });
  meals.forEach((m) => (m.__fridge = fridge));
  $('#fridge-results').innerHTML = `<p class="slot-label">Suggestions</p><div class="grid cols-3">${meals.map((m) => cardHTML(m)).join('')}</div>`;
}

async function buildWeek() {
  const breakfasts = await genMeals('breakfast', 7);
  const mains = await genMeals('main', 7);
  week = breakfasts.map((b, i) => ({ breakfast: b, main: mains[i] }));
}

async function pickCraving(id) {
  const { meal } = await postJSON('/api/craving', { craving: id });
  cravingMeal = reg(meal);
  render();
}
async function cravingFromText() {
  const text = $('#craving-input')?.value.trim();
  if (!text) return;
  try {
    const { meal } = await postJSON('/api/craving', { craving: text });
    cravingMeal = reg(meal);
    render();
  } catch {
    toast('No keto version of that yet — try pizza, burger, shawarma, pasta…');
  }
}
async function makeRestaurant() {
  restaurantDish = await buildRestaurantDish();
  render();
}
async function inventSauce(style, el) {
  if (!aiOn) { toast('Add an API key to invent sauces'); return; }
  const done = el ? busy(el) : () => {};
  try {
    const { sauce, error } = await postJSON('/api/sauce', { style: style || '' });
    if (!sauce) { toast(error ? `Sauce failed: ${error.slice(0, 70)}` : 'Sauce failed'); done(); return; }
    sauceResult = reg(sauce);
    render();
  } catch { toast('Sauce failed'); done(); }
}

async function buildRestaurantDish() {
  const { meals } = await postJSON('/api/meals', { mealType: 'main', count: 1, exclude: exclusion(), style: 'restaurant' });
  const dish = meals[0];
  dish.__restaurant = true;
  remember(dish);
  try {
    const { recipe, source } = await postJSON('/api/recipe', { meal: dish, style: 'restaurant' });
    recipe.__source = source;
    dish.recipe = recipe;
  } catch { /* keep the dish even if the write-up fails */ }
  return reg(dish);
}

function addToShop(meals) {
  for (const m of meals) for (const line of m.lines) store.shopping.push({ id: line.id, name: line.name, grams: line.grams });
  save();
  toast(`Added ${meals.length} meal${meals.length > 1 ? 's' : ''} to shopping list`);
}
function copyShop() {
  const text = aggregateShopping().map((i) => `${i.name} — ${i.grams} g`).join('\n');
  navigator.clipboard?.writeText(text).then(() => toast('Shopping list copied'), () => toast('Copy failed'));
}

// ── toast ──
let toastTimer;
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
}

// ── wire up ──
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'fridge-toggle') return; // handled on change
  handleAction(b.dataset.act, b.dataset.id, b);
});
document.addEventListener('change', (e) => { const b = e.target.closest('[data-act="fridge-toggle"]'); if (b) toggleFridge(b.dataset.id); });
document.addEventListener('input', (e) => {
  if (e.target.id !== 'fridge-search') return;
  const q = e.target.value.toLowerCase();
  $$('.pick').forEach((p) => { p.style.display = p.dataset.name.includes(q) ? '' : 'none'; });
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'craving-input') { e.preventDefault(); cravingFromText(); }
  if (e.target.id === 'sauce-input') { e.preventDefault(); inventSauce(e.target.value.trim()); }
});

async function init() {
  try {
    const h = await getJSON('/api/health');
    aiOn = h.ai;
    const chip = $('#ai-chip');
    chip.textContent = h.ai ? `AI · ${h.model}` : 'AI · offline';
    chip.classList.add(h.ai ? 'ai-on' : 'ai-off');
    $('#lib-count').textContent = `${h.ingredients} ingredients`;
  } catch { $('#ai-chip').textContent = 'AI · offline'; }
  try { ingredients = await getJSON('/api/ingredients'); } catch {}
  try { cravingList = (await getJSON('/api/cravings')).cravings; } catch {}
  try { saucesLib = (await getJSON('/api/sauces')).sauces; } catch {}
  render();
}
init();
