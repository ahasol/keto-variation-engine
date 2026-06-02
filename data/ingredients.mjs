// Keto ingredient library — the source of truth.
//
// Macros are per 100 g (raw unless noted), aligned to USDA FoodData Central.
//   per100 = { kcal, fat, protein, carb, fiber, sa }
//     carb = total carbohydrate · fiber = dietary fiber · sa = sugar alcohols
//   NET CARBS are computed (not stored): max(0, carb - fiber - sa). See engine/netcarbs.mjs.
//
// `portion` is the default grams used when this ingredient fills its slot.
// Nothing enters this file unless it is keto-legal at its typical portion.
// `provenance`: every number should ultimately be backed by USDA; ids noted where curated.

import { EXCLUDED } from './preferences.mjs';

// Full catalog. The exported INGREDIENTS list (below) drops anything listed in
// data/preferences.mjs `EXCLUDED`, so excluded foods never appear anywhere.
const CATALOG = [
  // ───────────────────────── PROTEINS ─────────────────────────
  // cuisines/methods constrain the variation engine so combos stay coherent.
  { id: 'chicken-thigh', name: 'Chicken thigh', cat: 'protein', per100: { kcal: 209, fat: 15, protein: 17, carb: 0, fiber: 0 }, portion: 180,
    cuisines: ['levantine', 'french', 'thai', 'indian', 'mexican', 'italian', 'greek', 'moroccan', 'american'], methods: ['air-fry', 'roast', 'skillet', 'grill', 'braise', 'stir-fry'], safety: 'cook-through' },
  { id: 'chicken-breast', name: 'Chicken breast', cat: 'protein', per100: { kcal: 120, fat: 2.6, protein: 22.5, carb: 0, fiber: 0 }, portion: 180,
    cuisines: ['levantine', 'french', 'thai', 'indian', 'italian', 'greek', 'japanese'], methods: ['skillet', 'grill', 'poach', 'roast', 'air-fry'], safety: 'cook-through' },
  { id: 'ribeye', name: 'Ribeye steak', cat: 'protein', per100: { kcal: 291, fat: 24, protein: 19, carb: 0, fiber: 0 }, portion: 200,
    cuisines: ['french', 'american', 'italian', 'japanese'], methods: ['skillet', 'grill', 'broil'], safety: 'any-doneness' },
  { id: 'ground-beef', name: 'Ground beef (80/20)', cat: 'protein', per100: { kcal: 254, fat: 20, protein: 17, carb: 0, fiber: 0 }, portion: 180,
    cuisines: ['mexican', 'italian', 'greek', 'american', 'moroccan', 'levantine'], methods: ['skillet', 'braise', 'grill'], safety: 'cook-through' },
  { id: 'short-rib', name: 'Beef short rib', cat: 'protein', per100: { kcal: 330, fat: 30, protein: 15, carb: 0, fiber: 0 }, portion: 200,
    cuisines: ['french', 'american', 'japanese', 'mexican'], methods: ['braise', 'slow-cook'], safety: 'cook-through' },
  { id: 'beef-tenderloin', name: 'Beef tenderloin', cat: 'protein', per100: { kcal: 247, fat: 17, protein: 22, carb: 0, fiber: 0 }, portion: 180,
    cuisines: ['french', 'japanese', 'italian'], methods: ['skillet', 'grill', 'raw-cured'], safety: 'tartare-ok-if-fresh' },
  { id: 'lamb-chop', name: 'Lamb chop', cat: 'protein', per100: { kcal: 282, fat: 23, protein: 17, carb: 0, fiber: 0 }, portion: 190,
    cuisines: ['greek', 'moroccan', 'indian', 'levantine', 'french'], methods: ['grill', 'skillet', 'roast'], safety: 'any-doneness' },
  { id: 'ground-lamb', name: 'Ground lamb', cat: 'protein', per100: { kcal: 282, fat: 23, protein: 17, carb: 0, fiber: 0 }, portion: 180,
    cuisines: ['greek', 'moroccan', 'levantine', 'indian'], methods: ['skillet', 'grill', 'braise'], safety: 'cook-through' },
  { id: 'pork-belly', name: 'Pork belly', cat: 'protein', per100: { kcal: 518, fat: 53, protein: 9, carb: 0, fiber: 0 }, portion: 150,
    cuisines: ['japanese', 'thai', 'american', 'french'], methods: ['roast', 'braise', 'slow-cook'], safety: 'cook-through' },
  { id: 'pork-chop', name: 'Pork chop', cat: 'protein', per100: { kcal: 196, fat: 12, protein: 21, carb: 0, fiber: 0 }, portion: 190,
    cuisines: ['french', 'italian', 'american', 'mexican'], methods: ['skillet', 'grill', 'roast'], safety: 'cook-through' },
  { id: 'duck-breast', name: 'Duck breast', cat: 'protein', per100: { kcal: 337, fat: 28, protein: 19, carb: 0, fiber: 0 }, portion: 180,
    cuisines: ['french', 'thai', 'japanese'], methods: ['skillet', 'roast'], safety: 'sear-rare-never-raw' },
  { id: 'salmon', name: 'Salmon fillet', cat: 'protein', per100: { kcal: 208, fat: 13, protein: 20, carb: 0, fiber: 0 }, portion: 180,
    cuisines: ['japanese', 'french', 'thai', 'mexican', 'greek'], methods: ['skillet', 'roast', 'grill', 'raw-cured'], safety: 'sashimi-only-if-sushi-grade' },
  { id: 'mackerel', name: 'Mackerel', cat: 'protein', per100: { kcal: 205, fat: 14, protein: 19, carb: 0, fiber: 0 }, portion: 170,
    cuisines: ['japanese', 'greek', 'moroccan', 'levantine'], methods: ['grill', 'broil', 'skillet'], safety: 'cook-through' },
  { id: 'sardines', name: 'Sardines', cat: 'protein', per100: { kcal: 208, fat: 11, protein: 25, carb: 0, fiber: 0 }, portion: 120,
    cuisines: ['italian', 'greek', 'moroccan'], methods: ['grill', 'skillet'], safety: 'ready-to-eat' },
  { id: 'shrimp', name: 'Shrimp', cat: 'protein', per100: { kcal: 85, fat: 0.5, protein: 20, carb: 0.2, fiber: 0 }, portion: 170,
    cuisines: ['thai', 'mexican', 'italian', 'japanese', 'french'], methods: ['skillet', 'grill', 'stir-fry', 'poach'], safety: 'cook-through' },
  { id: 'tuna', name: 'Tuna steak', cat: 'protein', per100: { kcal: 109, fat: 0.5, protein: 24, carb: 0, fiber: 0 }, portion: 170,
    cuisines: ['japanese', 'italian', 'mexican'], methods: ['skillet', 'grill', 'raw-cured'], safety: 'sear-rare-or-sushi-grade' },
  { id: 'cod', name: 'Cod fillet', cat: 'protein', per100: { kcal: 82, fat: 0.7, protein: 18, carb: 0, fiber: 0 }, portion: 190,
    cuisines: ['french', 'greek', 'italian', 'indian'], methods: ['roast', 'poach', 'skillet'], safety: 'cook-through' },
  { id: 'sea-bass', name: 'Sea bass', cat: 'protein', per100: { kcal: 97, fat: 2, protein: 18, carb: 0, fiber: 0 }, portion: 190,
    cuisines: ['french', 'greek', 'italian', 'thai'], methods: ['roast', 'skillet', 'grill', 'steam'], safety: 'cook-through' },
  { id: 'eggs', name: 'Eggs', cat: 'protein', per100: { kcal: 143, fat: 9.5, protein: 12.6, carb: 0.7, fiber: 0 }, portion: 100,
    cuisines: ['french', 'levantine', 'mexican', 'italian', 'indian', 'thai'], methods: ['skillet', 'poach', 'bake'], safety: 'soft-ok-if-fresh', breakfast: true },
  { id: 'bacon', name: 'Bacon', cat: 'protein', per100: { kcal: 541, fat: 42, protein: 37, carb: 0.6, fiber: 0 }, portion: 50,
    cuisines: ['american', 'french'], methods: ['skillet', 'air-fry', 'roast'], safety: 'cook-through', breakfast: true },
  { id: 'turkey-thigh', name: 'Turkey thigh', cat: 'protein', per100: { kcal: 144, fat: 7, protein: 19, carb: 0, fiber: 0 }, portion: 190,
    cuisines: ['american', 'mexican', 'french', 'levantine'], methods: ['roast', 'braise', 'skillet'], safety: 'cook-through' },
  { id: 'beef-liver', name: 'Beef liver', cat: 'protein', per100: { kcal: 135, fat: 3.6, protein: 20, carb: 3.9, fiber: 0 }, portion: 120,
    cuisines: ['french', 'levantine', 'italian'], methods: ['skillet'], safety: 'cook-through' },
  { id: 'smoked-salmon', name: 'Smoked salmon', cat: 'protein', per100: { kcal: 117, fat: 4.3, protein: 18, carb: 0, fiber: 0 }, portion: 70,
    cuisines: ['french', 'japanese'], methods: ['raw-cured'], safety: 'ready-to-eat', breakfast: true },

  // ───────────────────────── FATS ─────────────────────────
  { id: 'olive-oil', name: 'Extra-virgin olive oil', cat: 'fat', per100: { kcal: 884, fat: 100, protein: 0, carb: 0, fiber: 0 }, portion: 14 },
  { id: 'butter', name: 'Butter', cat: 'fat', per100: { kcal: 717, fat: 81, protein: 0.85, carb: 0.06, fiber: 0 }, portion: 14 },
  { id: 'ghee', name: 'Ghee', cat: 'fat', per100: { kcal: 900, fat: 100, protein: 0, carb: 0, fiber: 0 }, portion: 12 },
  { id: 'coconut-oil', name: 'Coconut oil', cat: 'fat', per100: { kcal: 892, fat: 100, protein: 0, carb: 0, fiber: 0 }, portion: 12 },
  { id: 'avocado-oil', name: 'Avocado oil', cat: 'fat', per100: { kcal: 884, fat: 100, protein: 0, carb: 0, fiber: 0 }, portion: 14 },
  { id: 'tallow', name: 'Beef tallow', cat: 'fat', per100: { kcal: 902, fat: 100, protein: 0, carb: 0, fiber: 0 }, portion: 12 },
  { id: 'sesame-oil', name: 'Toasted sesame oil', cat: 'fat', per100: { kcal: 884, fat: 100, protein: 0, carb: 0, fiber: 0 }, portion: 8 },
  { id: 'heavy-cream', name: 'Heavy cream', cat: 'fat', per100: { kcal: 340, fat: 36, protein: 2.8, carb: 2.8, fiber: 0 }, portion: 30 },

  // ───────────────────────── VEGETABLES (keto-legal) ─────────────────────────
  { id: 'spinach', name: 'Spinach', cat: 'veg', per100: { kcal: 23, fat: 0.4, protein: 2.9, carb: 3.6, fiber: 2.2 }, portion: 100, cuisines: ['french', 'italian', 'indian', 'levantine', 'greek'] },
  { id: 'kale', name: 'Kale', cat: 'veg', per100: { kcal: 49, fat: 0.9, protein: 4.3, carb: 8.8, fiber: 3.6 }, portion: 90, cuisines: ['italian', 'american', 'french'] },
  { id: 'broccoli', name: 'Broccoli', cat: 'veg', per100: { kcal: 34, fat: 0.4, protein: 2.8, carb: 6.6, fiber: 2.6 }, portion: 120, cuisines: ['italian', 'american', 'japanese', 'thai'] },
  { id: 'cauliflower', name: 'Cauliflower', cat: 'veg', per100: { kcal: 25, fat: 0.3, protein: 1.9, carb: 5, fiber: 2 }, portion: 130, cuisines: ['indian', 'levantine', 'moroccan', 'american', 'french'] },
  { id: 'zucchini', name: 'Zucchini', cat: 'veg', per100: { kcal: 17, fat: 0.3, protein: 1.2, carb: 3.1, fiber: 1 }, portion: 130, cuisines: ['italian', 'french', 'greek', 'levantine', 'mexican'] },
  { id: 'asparagus', name: 'Asparagus', cat: 'veg', per100: { kcal: 20, fat: 0.1, protein: 2.2, carb: 3.9, fiber: 2.1 }, portion: 120, cuisines: ['french', 'italian', 'japanese'] },
  { id: 'green-beans', name: 'Green beans', cat: 'veg', per100: { kcal: 31, fat: 0.2, protein: 1.8, carb: 7, fiber: 2.7 }, portion: 110, cuisines: ['french', 'thai', 'indian', 'italian'] },
  { id: 'cabbage', name: 'Cabbage', cat: 'veg', per100: { kcal: 25, fat: 0.1, protein: 1.3, carb: 5.8, fiber: 2.5 }, portion: 120, cuisines: ['french', 'japanese', 'thai', 'indian', 'american'] },
  { id: 'brussels', name: 'Brussels sprouts', cat: 'veg', per100: { kcal: 43, fat: 0.3, protein: 3.4, carb: 9, fiber: 3.8 }, portion: 100, cuisines: ['american', 'french', 'italian'] },
  { id: 'mushroom', name: 'Mushrooms', cat: 'veg', per100: { kcal: 22, fat: 0.3, protein: 3.1, carb: 3.3, fiber: 1 }, portion: 120, cuisines: ['french', 'italian', 'japanese', 'american'] },
  { id: 'bell-pepper', name: 'Bell pepper', cat: 'veg', per100: { kcal: 26, fat: 0.3, protein: 1, carb: 6, fiber: 2.1 }, portion: 90, cuisines: ['mexican', 'italian', 'thai', 'moroccan'] },
  { id: 'cucumber', name: 'Cucumber', cat: 'veg', per100: { kcal: 15, fat: 0.1, protein: 0.7, carb: 3.6, fiber: 0.5 }, portion: 100, cuisines: ['levantine', 'greek', 'thai', 'japanese'], raw: true },
  { id: 'romaine', name: 'Romaine lettuce', cat: 'veg', per100: { kcal: 17, fat: 0.3, protein: 1.2, carb: 3.3, fiber: 2.1 }, portion: 80, cuisines: ['mexican', 'greek', 'american', 'french'], raw: true },
  { id: 'arugula', name: 'Arugula', cat: 'veg', per100: { kcal: 25, fat: 0.7, protein: 2.6, carb: 3.7, fiber: 1.6 }, portion: 60, cuisines: ['italian', 'french', 'greek'], raw: true },
  { id: 'eggplant', name: 'Eggplant', cat: 'veg', per100: { kcal: 25, fat: 0.2, protein: 1, carb: 6, fiber: 3 }, portion: 120, cuisines: ['italian', 'greek', 'moroccan', 'levantine', 'indian'] },
  { id: 'avocado', name: 'Avocado', cat: 'veg', per100: { kcal: 160, fat: 15, protein: 2, carb: 9, fiber: 7 }, portion: 70, cuisines: ['mexican', 'american', 'thai'], raw: true },
  { id: 'cherry-tomato', name: 'Cherry tomatoes', cat: 'veg', per100: { kcal: 18, fat: 0.2, protein: 0.9, carb: 3.9, fiber: 1.2 }, portion: 80, cuisines: ['italian', 'greek', 'mexican', 'levantine'], raw: true },
  { id: 'radish', name: 'Radish', cat: 'veg', per100: { kcal: 16, fat: 0.1, protein: 0.7, carb: 3.4, fiber: 1.6 }, portion: 70, cuisines: ['french', 'japanese', 'mexican'], raw: true },
  { id: 'bok-choy', name: 'Bok choy', cat: 'veg', per100: { kcal: 13, fat: 0.2, protein: 1.5, carb: 2.2, fiber: 1 }, portion: 120, cuisines: ['japanese', 'thai'] },
  { id: 'shirataki', name: 'Shirataki noodles', cat: 'veg', per100: { kcal: 10, fat: 0, protein: 0, carb: 3, fiber: 3 }, portion: 150 },

  // ───────────────────────── FLAVOR SYSTEM (aromatics, acids, sauces' parts, finishing cheeses) ─────────────────────────
  // Used in small grams; carbs are real but tiny at portion. These are the building blocks of sauces (see profiles.mjs).
  { id: 'garlic', name: 'Garlic', cat: 'flavor', per100: { kcal: 149, fat: 0.5, protein: 6.4, carb: 33, fiber: 2.1 }, portion: 5 },
  { id: 'ginger', name: 'Ginger', cat: 'flavor', per100: { kcal: 80, fat: 0.8, protein: 1.8, carb: 18, fiber: 2 }, portion: 5 },
  { id: 'lemon-juice', name: 'Lemon juice', cat: 'flavor', per100: { kcal: 22, fat: 0.2, protein: 0.4, carb: 6.9, fiber: 0.3 }, portion: 8 },
  { id: 'lime-juice', name: 'Lime juice', cat: 'flavor', per100: { kcal: 25, fat: 0.1, protein: 0.4, carb: 8.4, fiber: 0.4 }, portion: 8 },
  { id: 'parsley', name: 'Parsley', cat: 'flavor', per100: { kcal: 36, fat: 0.8, protein: 3, carb: 6.3, fiber: 3.3 }, portion: 6 },
  { id: 'cilantro', name: 'Cilantro', cat: 'flavor', per100: { kcal: 23, fat: 0.5, protein: 2.1, carb: 3.7, fiber: 2.8 }, portion: 6 },
  { id: 'basil', name: 'Basil', cat: 'flavor', per100: { kcal: 23, fat: 0.6, protein: 3.2, carb: 2.7, fiber: 1.6 }, portion: 6 },
  { id: 'mint', name: 'Mint', cat: 'flavor', per100: { kcal: 44, fat: 0.7, protein: 3.3, carb: 8.4, fiber: 6.8 }, portion: 5 },
  { id: 'dill', name: 'Dill', cat: 'flavor', per100: { kcal: 43, fat: 1.1, protein: 3.5, carb: 7, fiber: 2.1 }, portion: 5 },
  { id: 'scallion', name: 'Scallion', cat: 'flavor', per100: { kcal: 32, fat: 0.2, protein: 1.8, carb: 7.3, fiber: 2.6 }, portion: 12 },
  { id: 'chili', name: 'Fresh chili', cat: 'flavor', per100: { kcal: 40, fat: 0.4, protein: 1.9, carb: 9, fiber: 1.5 }, portion: 5 },
  { id: 'dijon', name: 'Dijon mustard', cat: 'flavor', per100: { kcal: 66, fat: 4, protein: 4, carb: 6, fiber: 4 }, portion: 10 },
  { id: 'red-wine-vinegar', name: 'Red wine vinegar', cat: 'flavor', per100: { kcal: 19, fat: 0, protein: 0, carb: 0.3, fiber: 0 }, portion: 10 },
  { id: 'tahini', name: 'Tahini', cat: 'flavor', per100: { kcal: 595, fat: 54, protein: 17, carb: 21, fiber: 9 }, portion: 15 },
  { id: 'tamari', name: 'Tamari (soy)', cat: 'flavor', per100: { kcal: 60, fat: 0.1, protein: 10, carb: 5.6, fiber: 0.8 }, portion: 10 },
  { id: 'fish-sauce', name: 'Fish sauce', cat: 'flavor', per100: { kcal: 35, fat: 0, protein: 5, carb: 3.6, fiber: 0 }, portion: 8 },
  { id: 'coconut-milk', name: 'Coconut milk (full-fat)', cat: 'flavor', per100: { kcal: 230, fat: 24, protein: 2.3, carb: 3.3, fiber: 0 }, portion: 60 },
  { id: 'tomato-paste', name: 'Tomato paste', cat: 'flavor', per100: { kcal: 82, fat: 0.5, protein: 4.3, carb: 19, fiber: 4 }, portion: 12 },
  { id: 'capers', name: 'Capers', cat: 'flavor', per100: { kcal: 23, fat: 0.9, protein: 2.4, carb: 5, fiber: 3.2 }, portion: 8 },
  { id: 'anchovy', name: 'Anchovy', cat: 'flavor', per100: { kcal: 210, fat: 10, protein: 29, carb: 0, fiber: 0 }, portion: 8 },
  { id: 'olives', name: 'Olives', cat: 'flavor', per100: { kcal: 115, fat: 11, protein: 0.8, carb: 6, fiber: 3.2 }, portion: 20 },
  { id: 'parmesan', name: 'Parmesan', cat: 'flavor', per100: { kcal: 431, fat: 29, protein: 38, carb: 4, fiber: 0 }, portion: 12 },
  { id: 'feta', name: 'Feta', cat: 'flavor', per100: { kcal: 264, fat: 21, protein: 14, carb: 4, fiber: 0 }, portion: 25 },
  { id: 'greek-yogurt', name: 'Full-fat Greek yogurt', cat: 'flavor', per100: { kcal: 97, fat: 5, protein: 9, carb: 3.6, fiber: 0 }, portion: 45 },
  { id: 'mozzarella', name: 'Mozzarella', cat: 'flavor', per100: { kcal: 300, fat: 22, protein: 22, carb: 2.2, fiber: 0 }, portion: 40 },
  { id: 'cheddar', name: 'Cheddar', cat: 'flavor', per100: { kcal: 403, fat: 33, protein: 25, carb: 1.3, fiber: 0 }, portion: 30 },
  { id: 'sour-cream', name: 'Sour cream', cat: 'flavor', per100: { kcal: 198, fat: 19, protein: 2.4, carb: 4.6, fiber: 0 }, portion: 30 },
  { id: 'mayo', name: 'Avocado-oil mayo', cat: 'flavor', per100: { kcal: 680, fat: 75, protein: 1, carb: 0.6, fiber: 0 }, portion: 15 },
  { id: 'cottage-cheese', name: 'Cottage cheese', cat: 'flavor', per100: { kcal: 98, fat: 4.3, protein: 11, carb: 3.4, fiber: 0 }, portion: 80 },
  { id: 'ricotta', name: 'Ricotta', cat: 'flavor', per100: { kcal: 174, fat: 13, protein: 11, carb: 3, fiber: 0 }, portion: 60 },
  { id: 'hot-sauce', name: 'Hot sauce', cat: 'flavor', per100: { kcal: 12, fat: 0.4, protein: 0.5, carb: 1.8, fiber: 0.4 }, portion: 12 },
  { id: 'cumin', name: 'Cumin', cat: 'flavor', per100: { kcal: 375, fat: 22, protein: 18, carb: 44, fiber: 11 }, portion: 2 },
  { id: 'paprika', name: 'Paprika', cat: 'flavor', per100: { kcal: 282, fat: 13, protein: 14, carb: 54, fiber: 35 }, portion: 2 },
  { id: 'turmeric', name: 'Turmeric', cat: 'flavor', per100: { kcal: 312, fat: 3.3, protein: 9.7, carb: 67, fiber: 22 }, portion: 2 },
  { id: 'sumac', name: 'Sumac', cat: 'flavor', per100: { kcal: 274, fat: 9, protein: 5, carb: 60, fiber: 30 }, portion: 2 },
  { id: 'garam-masala', name: 'Garam masala', cat: 'flavor', per100: { kcal: 379, fat: 15, protein: 16, carb: 45, fiber: 21 }, portion: 3 },
  { id: 'sesame-seeds', name: 'Sesame seeds', cat: 'flavor', per100: { kcal: 573, fat: 50, protein: 18, carb: 23, fiber: 12 }, portion: 6 },
  // --- added for richer sauces (spices/herbs used in small grams; carbs/100g look high but portions are tiny) ---
  { id: 'black-pepper', name: 'Black pepper', cat: 'flavor', per100: { kcal: 251, fat: 3.3, protein: 10, carb: 64, fiber: 25 }, portion: 1 },
  { id: 'apple-cider-vinegar', name: 'Apple cider vinegar', cat: 'flavor', per100: { kcal: 22, fat: 0, protein: 0, carb: 0.9, fiber: 0 }, portion: 10 },
  { id: 'white-miso', name: 'White miso', cat: 'flavor', per100: { kcal: 199, fat: 6, protein: 12, carb: 26, fiber: 5 }, portion: 12 },
  { id: 'harissa', name: 'Harissa', cat: 'flavor', per100: { kcal: 90, fat: 6, protein: 3, carb: 9, fiber: 4 }, portion: 12 },
  { id: 'sambal-oelek', name: 'Sambal oelek', cat: 'flavor', per100: { kcal: 30, fat: 0.5, protein: 1.5, carb: 6, fiber: 2 }, portion: 10 },
  { id: 'worcestershire', name: 'Worcestershire sauce', cat: 'flavor', per100: { kcal: 78, fat: 0, protein: 0, carb: 19, fiber: 0 }, portion: 5 },
  { id: 'nutritional-yeast', name: 'Nutritional yeast', cat: 'flavor', per100: { kcal: 325, fat: 4, protein: 50, carb: 36, fiber: 22 }, portion: 5 },
  { id: 'oregano', name: 'Oregano (dried)', cat: 'flavor', per100: { kcal: 265, fat: 4.3, protein: 9, carb: 69, fiber: 43 }, portion: 1 },
  { id: 'thyme', name: 'Thyme (dried)', cat: 'flavor', per100: { kcal: 276, fat: 7, protein: 9, carb: 64, fiber: 37 }, portion: 1 },
  { id: 'rosemary', name: 'Rosemary (dried)', cat: 'flavor', per100: { kcal: 331, fat: 15, protein: 5, carb: 64, fiber: 43 }, portion: 1 },
  { id: 'tarragon', name: 'Tarragon', cat: 'flavor', per100: { kcal: 295, fat: 7, protein: 23, carb: 50, fiber: 7 }, portion: 1 },
  { id: 'chives', name: 'Chives', cat: 'flavor', per100: { kcal: 30, fat: 0.7, protein: 3.3, carb: 4.4, fiber: 2.5 }, portion: 5 },
  { id: 'smoked-paprika', name: 'Smoked paprika', cat: 'flavor', per100: { kcal: 282, fat: 13, protein: 14, carb: 54, fiber: 35 }, portion: 2 },
  { id: 'coriander', name: 'Coriander (ground)', cat: 'flavor', per100: { kcal: 298, fat: 18, protein: 12, carb: 55, fiber: 42 }, portion: 2 },
  { id: 'cayenne', name: 'Cayenne', cat: 'flavor', per100: { kcal: 318, fat: 17, protein: 12, carb: 57, fiber: 27 }, portion: 1 },
  { id: 'chili-flakes', name: 'Chili flakes', cat: 'flavor', per100: { kcal: 282, fat: 14, protein: 12, carb: 50, fiber: 33 }, portion: 1 },
  { id: 'onion-powder', name: 'Onion powder', cat: 'flavor', per100: { kcal: 341, fat: 1, protein: 10, carb: 79, fiber: 15 }, portion: 2 },
  { id: 'garlic-powder', name: 'Garlic powder', cat: 'flavor', per100: { kcal: 331, fat: 0.7, protein: 17, carb: 73, fiber: 9 }, portion: 2 },
  { id: 'chipotle-powder', name: 'Chipotle powder', cat: 'flavor', per100: { kcal: 282, fat: 8, protein: 13, carb: 56, fiber: 28 }, portion: 2 },
  { id: 'creme-fraiche', name: 'Crème fraîche', cat: 'flavor', per100: { kcal: 340, fat: 36, protein: 2.2, carb: 3, fiber: 0 }, portion: 30 },
  { id: 'blue-cheese', name: 'Blue cheese', cat: 'flavor', per100: { kcal: 353, fat: 29, protein: 21, carb: 2.3, fiber: 0 }, portion: 25 },
  { id: 'goat-cheese', name: 'Goat cheese', cat: 'flavor', per100: { kcal: 290, fat: 21, protein: 19, carb: 2.5, fiber: 0 }, portion: 30 },
  { id: 'coconut-cream', name: 'Coconut cream', cat: 'flavor', per100: { kcal: 330, fat: 35, protein: 3.6, carb: 6.6, fiber: 2.2 }, portion: 30 },
  { id: 'pickles', name: 'Dill pickles', cat: 'flavor', per100: { kcal: 12, fat: 0.2, protein: 0.5, carb: 2.3, fiber: 1 }, portion: 20 },

  // ───────────────────────── DESSERT (keto baking & sweets) ─────────────────────────
  { id: 'almond-flour', name: 'Almond flour', cat: 'dessert', per100: { kcal: 571, fat: 50, protein: 21, carb: 21, fiber: 11 }, portion: 25, role: 'base' },
  { id: 'coconut-flour', name: 'Coconut flour', cat: 'dessert', per100: { kcal: 400, fat: 13, protein: 18, carb: 60, fiber: 39 }, portion: 14, role: 'base' },
  { id: 'erythritol', name: 'Erythritol', cat: 'dessert', per100: { kcal: 0, fat: 0, protein: 0, carb: 100, fiber: 0, sa: 100 }, portion: 15, role: 'sweetener' },
  { id: 'monk-fruit', name: 'Monk fruit sweetener', cat: 'dessert', per100: { kcal: 0, fat: 0, protein: 0, carb: 100, fiber: 0, sa: 100 }, portion: 8, role: 'sweetener' },
  { id: 'allulose', name: 'Allulose', cat: 'dessert', per100: { kcal: 20, fat: 0, protein: 0, carb: 100, fiber: 0, sa: 100 }, portion: 12, role: 'sweetener' },
  { id: 'dark-choc-90', name: 'Dark chocolate (90%)', cat: 'dessert', per100: { kcal: 600, fat: 55, protein: 8, carb: 14, fiber: 7 }, portion: 15, role: 'feature' },
  { id: 'cocoa', name: 'Cocoa powder (unsweetened)', cat: 'dessert', per100: { kcal: 228, fat: 14, protein: 20, carb: 58, fiber: 37 }, portion: 8, role: 'feature' },
  { id: 'raspberries', name: 'Raspberries', cat: 'dessert', per100: { kcal: 52, fat: 0.7, protein: 1.2, carb: 12, fiber: 6.5 }, portion: 50, role: 'fruit' },
  { id: 'blackberries', name: 'Blackberries', cat: 'dessert', per100: { kcal: 43, fat: 0.5, protein: 1.4, carb: 10, fiber: 5.3 }, portion: 50, role: 'fruit' },
  { id: 'strawberries', name: 'Strawberries', cat: 'dessert', per100: { kcal: 32, fat: 0.3, protein: 0.7, carb: 7.7, fiber: 2 }, portion: 50, role: 'fruit' },
  { id: 'chia', name: 'Chia seeds', cat: 'dessert', per100: { kcal: 486, fat: 31, protein: 17, carb: 42, fiber: 34 }, portion: 15, role: 'base' },
  { id: 'coconut-flakes', name: 'Coconut flakes (unsweetened)', cat: 'dessert', per100: { kcal: 660, fat: 64, protein: 7, carb: 24, fiber: 16 }, portion: 12, role: 'texture' },
  { id: 'almonds', name: 'Almonds', cat: 'dessert', per100: { kcal: 579, fat: 50, protein: 21, carb: 22, fiber: 12.5 }, portion: 15, role: 'texture' },
  { id: 'walnuts', name: 'Walnuts', cat: 'dessert', per100: { kcal: 654, fat: 65, protein: 15, carb: 14, fiber: 6.7 }, portion: 15, role: 'texture' },
  { id: 'pecans', name: 'Pecans', cat: 'dessert', per100: { kcal: 691, fat: 72, protein: 9, carb: 14, fiber: 9.6 }, portion: 15, role: 'texture' },
  { id: 'blueberries', name: 'Blueberries', cat: 'dessert', per100: { kcal: 57, fat: 0.3, protein: 0.7, carb: 14, fiber: 2.4 }, portion: 30, role: 'fruit' },
  { id: 'almond-butter', name: 'Almond butter', cat: 'dessert', per100: { kcal: 614, fat: 56, protein: 21, carb: 19, fiber: 10 }, portion: 16, role: 'feature' },
  { id: 'peanut-butter', name: 'Peanut butter (no sugar)', cat: 'flavor', per100: { kcal: 588, fat: 50, protein: 25, carb: 20, fiber: 6 }, portion: 16, role: 'feature' },
  { id: 'mascarpone', name: 'Mascarpone', cat: 'dessert', per100: { kcal: 429, fat: 44, protein: 4, carb: 3, fiber: 0 }, portion: 50, role: 'cream' },
  { id: 'cream-cheese', name: 'Cream cheese', cat: 'flavor', per100: { kcal: 342, fat: 34, protein: 6, carb: 4, fiber: 0 }, portion: 40, role: 'cream' },
  { id: 'dessert-cream', name: 'Heavy cream', cat: 'dessert', per100: { kcal: 340, fat: 36, protein: 2.8, carb: 2.8, fiber: 0 }, portion: 45, role: 'cream' },
  { id: 'vanilla', name: 'Vanilla extract', cat: 'dessert', per100: { kcal: 288, fat: 0.1, protein: 0.1, carb: 13, fiber: 0 }, portion: 3, role: 'aroma' },
  { id: 'dessert-egg', name: 'Egg', cat: 'dessert', per100: { kcal: 143, fat: 9.5, protein: 12.6, carb: 0.7, fiber: 0 }, portion: 50, role: 'binder' },
];

export const INGREDIENTS = CATALOG.filter((i) => !EXCLUDED.has(i.id));

export const BY_ID = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

export function ingredient(id) {
  const ing = BY_ID[id];
  if (!ing) throw new Error(`Unknown ingredient id: ${id}`);
  return ing;
}

export const BY_CAT = INGREDIENTS.reduce((acc, i) => {
  (acc[i.cat] ||= []).push(i);
  return acc;
}, {});
