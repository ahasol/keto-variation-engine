<p align="center">
  <img src="docs/banner.svg" alt="Keto Variation Engine" width="100%">
</p>

# 🥑 Keto Variation Engine

A local-first web app that fights keto boredom. It knows a library of keto-legal ingredients and
recombines them — **protein × treatment × method × sauce × vegetable × fat × cuisine** — into
thousands of coherent, **carb-counted** breakfasts, mains, desserts, cravings, and sauces, never
repeating what you've eaten lately. Built around a strict **20 g net-carb/day** target.

> **Zero dependencies. Runs with `node server.mjs`. Fully functional offline — an optional AI layer adds the prose and on-demand creativity.**

## Why it exists

Keto works, but it gets repetitive — and repetition is what makes people quit. This turns a fixed
set of keto-legal ingredients into a near-endless stream of *different* meals, with the nutrition
**guaranteed by data, not guessed by a model**.

## The core idea — database-truth + AI-creativity

The whole design rests on a hard separation of responsibilities:

- **A curated database is the source of truth.** Every ingredient is keto-legal with USDA-aligned
  macros per 100 g. Net carbs are *computed* (`total − fiber − sugar alcohols`), never guessed.
- **A deterministic engine composes the meals** from slots, enforces the per-meal carb budget, and
  steers away from recent repeats — so every suggestion is keto *by construction*.
- **The AI only describes or recombines what the engine already validated.** It writes recipe prose,
  plays a chef persona, or proposes a composition — but only **from a legal pantry that the engine
  then re-validates and re-carb-counts**. The model can't introduce an off-plan ingredient or change
  a number.

That separation is what makes the creativity *safe*: the model can be as inventive as it likes and
the result is still keto, with honest macros.

## Features

- **Today / Week** — non-repeating breakfast, main, and optional dessert with a live daily net-carb total.
- **Mains with “twists”** — every main gets a treatment (sumac crust, harissa butter, chimichurri marinade…) and a varied, dish-like name. ~53,000 main combinations.
- **✨ Surprise me** — the AI invents a main’s entire composition from a legal pantry; the engine validates every ingredient and computes the carbs.
- **Restaurant mode** — a chef persona plates a premium “signature dish” with a menu tagline and a chef’s note.
- **Craving Translator** — type *pizza* / *shawarma* / *ramen* and get a keto version (19 keto-by-design builds), with fuzzy, typo-tolerant matching.
- **Sauces** — a 15-sauce library plus AI-invented sauces drawn from a 71-ingredient flavor pantry (by style or free text).
- **Fridge mode** — build mains around what you actually have.
- **Favorites, ratings, shopping list** — stored locally in your browser.

## Tech & architecture

- **Backend** — a small zero-dependency Node HTTP server (`server.mjs`): static host + a JSON API. No framework, no build step.
- **Engine** — pure JS modules: `netcarbs` (the math), `variation` (slot composition · anti-repetition · budgeting), `cravings`, `sauces`, `compose` (AI-compose), `recipe` (AI provider layer).
- **Data** — `ingredients.mjs` (the keto library), `profiles.mjs` (cuisines, methods, sauces, twists), `cravings.mjs`.
- **AI layer (optional, pluggable)** — auto-detects Google **Gemini** (free tier), **Anthropic**, or any **OpenAI-compatible** endpoint (Groq, OpenRouter, local **Ollama**). Called lazily and on-demand, so generation stays instant and offline-capable.
- **Frontend** — vanilla JS, no framework, no build.

```
data/        keto library + slot vocabulary (the source of truth)
engine/      net-carb math · variation · cravings · sauces · AI-compose · recipe/provider layer
server.mjs   zero-dependency HTTP server + JSON API
public/      the UI (index.html, app.js, styles.css)
```

## Run it

```bash
node server.mjs        # then open http://127.0.0.1:4646
```

Requires Node 18+. No `npm install`.

### Optional: AI recipes

Copy `.env.example` to `.env.local` and add **one** key — a free Google Gemini key works great:

```
GEMINI_API_KEY=...     # free, no credit card: https://aistudio.google.com/apikey
```

Without a key, the app falls back to built-in template recipes and still works fully.

## Design notes

- **Net carbs are computed, never trusted to the model** — even AI-composed meals are re-validated against the database and recomputed.
- **Anti-repetition across multiple axes** (protein, cuisine, method, sauce, twist) so consecutive shuffles feel genuinely different.
- **Graceful degradation** — every AI call falls back to an offline template if the key is missing or the request fails.

## License

MIT © 2026 Ahmed Soliman
