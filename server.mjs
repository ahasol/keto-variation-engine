// Keto Variation Engine — local server.
// Zero dependencies: Node's built-in http/fs + global fetch (Node 18+).
// Run:  node server.mjs   then open http://localhost:4646

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generate } from './engine/variation.mjs';
import { listCravings, generateCraving } from './engine/cravings.mjs';
import { aiCompose } from './engine/compose.mjs';
import { listSauces, aiSauce } from './engine/sauces.mjs';
import { aiRecipe, templateRecipe, llmInfo } from './engine/recipe.mjs';
import { INGREDIENTS, BY_CAT } from './data/ingredients.mjs';
import { netCarbPer100 } from './engine/netcarbs.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC = join(ROOT, 'public');
const PORT = process.env.PORT || 4646;

// ── tiny .env.local loader (KEY=value lines) so no dotenv dependency is needed ──
(function loadEnv() {
  const f = join(ROOT, '.env.local');
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
})();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 1e6) reject(new Error('Body too large'));
    });
    req.on('end', () => resolve(data ? JSON.parse(data) : {}));
    req.on('error', reject);
  });
}

// Categorized library for the fridge picker (with net carbs precomputed).
function ingredientsPayload() {
  const cats = {};
  for (const cat of Object.keys(BY_CAT)) {
    cats[cat] = BY_CAT[cat].map((i) => ({ id: i.id, name: i.name, netCarbs: Math.round(netCarbPer100(i.per100) * 10) / 10 }));
  }
  return { count: INGREDIENTS.length, categories: cats };
}

async function handleAPI(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    const ai = llmInfo();
    return sendJSON(res, 200, { ok: true, ai: ai.on, provider: ai.provider, model: ai.model, ingredients: INGREDIENTS.length });
  }
  if (req.method === 'GET' && url.pathname === '/api/ingredients') {
    return sendJSON(res, 200, ingredientsPayload());
  }
  if (req.method === 'POST' && url.pathname === '/api/meals') {
    const body = await readBody(req);
    const { mealType = 'main', count = 1, exclude = {}, fridge = null, carbCeiling, style = null } = body;
    const meals = generate(mealType, { count, exclude, fridge, style, ...(carbCeiling ? { carbCeiling } : {}) });
    return sendJSON(res, 200, { meals });
  }
  if (req.method === 'GET' && url.pathname === '/api/cravings') {
    return sendJSON(res, 200, { cravings: listCravings() });
  }
  if (req.method === 'POST' && url.pathname === '/api/craving') {
    const { craving } = await readBody(req);
    const meal = generateCraving(craving);
    if (!meal) return sendJSON(res, 404, { error: `No keto template for "${craving}"` });
    return sendJSON(res, 200, { meal });
  }
  if (req.method === 'GET' && url.pathname === '/api/sauces') {
    return sendJSON(res, 200, { sauces: listSauces() });
  }
  if (req.method === 'POST' && url.pathname === '/api/sauce') {
    const { style } = await readBody(req);
    try {
      return sendJSON(res, 200, { sauce: await aiSauce({ style }) });
    } catch (err) {
      return sendJSON(res, 200, { error: String(err.message || err) });
    }
  }
  if (req.method === 'POST' && url.pathname === '/api/compose') {
    const { meal } = await readBody(req);
    if (!meal?.slots?.proteinId) return sendJSON(res, 400, { error: 'a main meal is required' });
    try {
      return sendJSON(res, 200, { meal: await aiCompose(meal) });
    } catch (err) {
      return sendJSON(res, 200, { error: String(err.message || err) });
    }
  }
  if (req.method === 'POST' && url.pathname === '/api/recipe') {
    const { meal, style = null } = await readBody(req);
    if (!meal?.lines) return sendJSON(res, 400, { error: 'meal required' });
    try {
      const ai = await aiRecipe(meal, { style });
      if (ai) return sendJSON(res, 200, { recipe: ai, source: 'ai' });
      return sendJSON(res, 200, { recipe: templateRecipe(meal, { style }), source: 'template' });
    } catch (err) {
      // AI failed — degrade gracefully to the offline recipe and report why.
      return sendJSON(res, 200, { recipe: templateRecipe(meal, { style }), source: 'template', error: String(err.message || err) });
    }
  }
  return sendJSON(res, 404, { error: 'not found' });
}

async function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const path = normalize(join(PUBLIC, rel));
  if (!path.startsWith(PUBLIC)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  try {
    const data = await readFile(path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('not found');
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (url.pathname.startsWith('/api/')) await handleAPI(req, res, url);
    else await serveStatic(req, res, url);
  } catch (err) {
    sendJSON(res, 500, { error: String(err.message || err) });
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  ⚠ Port ${PORT} is already in use — another instance may be running.\n     Run on a different port:  PORT=4647 node server.mjs\n`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, '127.0.0.1', () => {
  const info = llmInfo();
  const ai = info.on ? `on (${info.provider} · ${info.model})` : 'off — add a key to .env.local (see .env.example)';
  console.log(`\n  🥑 Keto Variation Engine`);
  console.log(`  → http://localhost:${PORT}`);
  console.log(`  → ${INGREDIENTS.length} ingredients · AI recipes: ${ai}\n`);
});
