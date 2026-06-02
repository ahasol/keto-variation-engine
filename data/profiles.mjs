// Slot vocabulary for the variation engine.
//
// A meal = protein × method × sauce × vegetable × fat × cuisine × texture.
// Cuisine profiles bias the other slots so combinations are coherent
// (Lebanese garlic-yogurt on air-fried chicken — not random duck-and-jam).
//
// Sauces and textures are COMPOSITE: they list real ingredient ids + grams,
// so they contribute accurate net carbs AND feed the shopping list.

export const METHODS = {
  'air-fry': { label: 'Air-fried', verb: 'air-fry' },
  roast: { label: 'Roasted', verb: 'roast' },
  skillet: { label: 'Pan-seared', verb: 'sear in a hot skillet' },
  grill: { label: 'Grilled', verb: 'grill' },
  broil: { label: 'Broiled', verb: 'broil' },
  braise: { label: 'Braised', verb: 'braise low and slow' },
  'slow-cook': { label: 'Slow-cooked', verb: 'slow-cook' },
  'stir-fry': { label: 'Stir-fried', verb: 'stir-fry over high heat' },
  poach: { label: 'Poached', verb: 'gently poach' },
  steam: { label: 'Steamed', verb: 'steam' },
  bake: { label: 'Baked', verb: 'bake' },
  'raw-cured': { label: 'Raw / cured', verb: 'serve raw (tartare/crudo style)' },
};

// Composite sauces. `parts` reference ingredient ids in data/ingredients.mjs.
export const SAUCES = {
  'garlic-yogurt': { label: 'Garlic-yogurt', cuisines: ['levantine', 'greek'], parts: [['greek-yogurt', 45], ['garlic', 4], ['olive-oil', 7], ['lemon-juice', 6]] },
  'tahini-lemon': { label: 'Tahini-lemon', cuisines: ['levantine', 'moroccan'], parts: [['tahini', 15], ['lemon-juice', 8], ['garlic', 3]] },
  'herb-butter': { label: 'Herb butter', cuisines: ['french', 'american'], parts: [['butter', 16], ['parsley', 5], ['garlic', 3]] },
  'cream-mushroom': { label: 'Creamy mushroom', cuisines: ['french', 'italian'], parts: [['heavy-cream', 30], ['mushroom', 60], ['butter', 8]] },
  'dijon-cream': { label: 'Dijon cream', cuisines: ['french'], parts: [['heavy-cream', 30], ['dijon', 10]] },
  chimichurri: { label: 'Chimichurri', cuisines: ['mexican', 'american'], parts: [['parsley', 8], ['cilantro', 6], ['garlic', 4], ['olive-oil', 14], ['red-wine-vinegar', 8], ['chili', 3]] },
  'salsa-verde': { label: 'Salsa verde', cuisines: ['italian', 'french'], parts: [['parsley', 8], ['capers', 8], ['anchovy', 6], ['olive-oil', 14], ['lemon-juice', 6]] },
  pesto: { label: 'Basil pesto', cuisines: ['italian'], parts: [['basil', 10], ['parmesan', 12], ['olive-oil', 16], ['garlic', 3]] },
  'coconut-curry': { label: 'Coconut curry', cuisines: ['thai', 'indian'], parts: [['coconut-milk', 60], ['ginger', 5], ['garlic', 4], ['chili', 4], ['fish-sauce', 6]] },
  'lime-chili': { label: 'Lime-chili', cuisines: ['thai', 'mexican'], parts: [['lime-juice', 10], ['chili', 4], ['fish-sauce', 6], ['cilantro', 6]] },
  'masala-yogurt': { label: 'Masala-yogurt', cuisines: ['indian'], parts: [['greek-yogurt', 45], ['garam-masala', 3], ['ginger', 4], ['garlic', 4]] },
  'lemon-oregano': { label: 'Lemon-oregano', cuisines: ['greek'], parts: [['lemon-juice', 10], ['olive-oil', 14], ['garlic', 3]] },
  'sesame-tamari': { label: 'Sesame-tamari', cuisines: ['japanese'], parts: [['tamari', 10], ['sesame-oil', 8], ['ginger', 4], ['scallion', 12]] },
  'charmoula': { label: 'Charmoula', cuisines: ['moroccan'], parts: [['cilantro', 8], ['cumin', 2], ['paprika', 2], ['garlic', 4], ['olive-oil', 14], ['lemon-juice', 6]] },
  'brown-butter': { label: 'Brown butter & capers', cuisines: ['french', 'italian'], parts: [['butter', 16], ['capers', 8], ['lemon-juice', 6]] },
};

// Composite textures (the finishing crunch/fresh element).
export const TEXTURES = {
  'crispy-skin': { label: 'crisp skin', parts: [] },
  'toasted-sesame': { label: 'toasted sesame', parts: [['sesame-seeds', 6]] },
  'fresh-herbs': { label: 'fresh herb shower', parts: [['parsley', 5]] },
  'cucumber-salad': { label: 'cucumber salad', parts: [['cucumber', 80], ['olive-oil', 7], ['lemon-juice', 5]] },
  'shaved-radish': { label: 'shaved radish', parts: [['radish', 60]] },
  'crispy-capers': { label: 'fried capers', parts: [['capers', 8], ['olive-oil', 8]] },
  'feta-crumble': { label: 'feta crumble', parts: [['feta', 25]] },
  'parmesan-crisp': { label: 'parmesan crisp', parts: [['parmesan', 15]] },
  'chili-crunch': { label: 'chili crunch', parts: [['chili', 4], ['sesame-oil', 6]] },
  'avocado-slice': { label: 'sliced avocado', parts: [['avocado', 60]] },
};

// Creative "twists" — a treatment applied to the protein (rub, marinade, glaze,
// crust, stuff, baste). This is what turns "grilled chicken" into an actual dish.
// chip = card label · adj = adjective used in the name · verb = recipe step · parts = DB ingredients added.
export const TWISTS = {
  'sumac-crust':          { chip: 'sumac crust',           adj: 'sumac-crusted',          verb: 'rub',      cuisines: ['levantine', 'greek', 'moroccan'],  parts: [['sumac', 3], ['olive-oil', 10], ['garlic', 3]] },
  'zaatar-crust':         { chip: "za'atar crust",         adj: "za'atar-crusted",        verb: 'crust',    cuisines: ['levantine', 'greek'],              parts: [['sesame-seeds', 5], ['sumac', 2], ['olive-oil', 10]] },
  'harissa-butter':       { chip: 'harissa butter',        adj: 'harissa-glazed',         verb: 'glaze',    cuisines: ['moroccan', 'levantine'],           parts: [['chili', 4], ['paprika', 2], ['cumin', 2], ['butter', 14]] },
  'garlic-herb-butter':   { chip: 'garlic-herb butter',    adj: 'garlic-herb-basted',     verb: 'baste',    cuisines: ['french', 'american', 'italian'],   parts: [['butter', 14], ['garlic', 4], ['parsley', 5]] },
  'lemon-garlic':         { chip: 'lemon-garlic marinade', adj: 'lemon-garlic',           verb: 'marinate', cuisines: ['greek', 'levantine', 'italian'],   parts: [['lemon-juice', 10], ['garlic', 4], ['olive-oil', 10]] },
  'spiced-yogurt':        { chip: 'spiced-yogurt marinade',adj: 'yogurt-marinated',       verb: 'marinate', cuisines: ['indian', 'levantine'],             parts: [['greek-yogurt', 30], ['garam-masala', 3], ['ginger', 4], ['garlic', 4]] },
  'tamari-glaze':         { chip: 'tamari-sesame glaze',   adj: 'tamari-glazed',          verb: 'glaze',    cuisines: ['japanese'],                        parts: [['tamari', 10], ['sesame-oil', 6], ['ginger', 4]] },
  'coconut-chili':        { chip: 'coconut-chili',         adj: 'coconut-chili braised',  verb: 'braise',   cuisines: ['thai', 'indian'],                  parts: [['coconut-milk', 50], ['chili', 4], ['lime-juice', 6], ['fish-sauce', 5]] },
  'brown-butter-caper':   { chip: 'brown butter & capers', adj: 'brown-butter-basted',    verb: 'baste',    cuisines: ['french', 'italian'],               parts: [['butter', 14], ['capers', 8], ['lemon-juice', 6]] },
  'anchovy-garlic':       { chip: 'anchovy-garlic crust',  adj: 'anchovy-garlic-crusted', verb: 'crust',    cuisines: ['italian', 'french'],               parts: [['anchovy', 6], ['garlic', 4], ['olive-oil', 8], ['parsley', 4]] },
  'cumin-paprika':        { chip: 'cumin-paprika rub',     adj: 'cumin-paprika-rubbed',   verb: 'rub',      cuisines: ['mexican', 'moroccan', 'american'], parts: [['cumin', 2], ['paprika', 2], ['chili', 3], ['olive-oil', 6]] },
  'dijon-herb':           { chip: 'Dijon-herb crust',      adj: 'Dijon-crusted',          verb: 'crust',    cuisines: ['french'],                          parts: [['dijon', 12], ['parsley', 4], ['olive-oil', 6]] },
  'chili-lime':           { chip: 'chili-lime',            adj: 'chili-lime',             verb: 'marinate', cuisines: ['mexican', 'thai'],                 parts: [['lime-juice', 10], ['chili', 4], ['olive-oil', 6]] },
  'ginger-scallion':      { chip: 'ginger-scallion',       adj: 'ginger-scallion',        verb: 'top',      cuisines: ['japanese', 'thai'],                parts: [['ginger', 5], ['scallion', 12], ['sesame-oil', 6]] },
  'feta-stuffed':         { chip: 'feta & herb stuffed',   adj: 'feta-stuffed',           verb: 'stuff',    cuisines: ['greek', 'levantine'],              parts: [['feta', 25], ['parsley', 4], ['garlic', 3]] },
  'olive-tapenade':       { chip: 'olive tapenade',        adj: 'tapenade-topped',        verb: 'top',      cuisines: ['greek', 'italian', 'french'],      parts: [['olives', 20], ['capers', 6], ['olive-oil', 8]] },
  'parmesan-crust':       { chip: 'parmesan crust',        adj: 'parmesan-crusted',       verb: 'crust',    cuisines: ['italian', 'french'],               parts: [['parmesan', 15], ['almond-flour', 12]] },
  'chimichurri-marinade': { chip: 'chimichurri marinade',  adj: 'chimichurri-marinated',  verb: 'marinate', cuisines: ['american', 'mexican'],             parts: [['parsley', 6], ['cilantro', 5], ['garlic', 3], ['red-wine-vinegar', 6], ['olive-oil', 10]] },
};

// Cuisine profiles bias method/sauce/fat/veg/texture choices.
export const CUISINES = {
  levantine: { label: 'Lebanese / Levantine', methods: ['air-fry', 'grill', 'skillet', 'roast'], fats: ['olive-oil', 'butter'], sauces: ['garlic-yogurt', 'tahini-lemon'], veg: ['cucumber', 'zucchini', 'eggplant', 'cauliflower', 'cherry-tomato'], textures: ['cucumber-salad', 'fresh-herbs', 'feta-crumble'] },
  french: { label: 'French', methods: ['skillet', 'roast', 'braise', 'poach'], fats: ['butter', 'olive-oil'], sauces: ['herb-butter', 'cream-mushroom', 'dijon-cream', 'brown-butter', 'salsa-verde'], veg: ['asparagus', 'green-beans', 'mushroom', 'spinach', 'cauliflower'], textures: ['fresh-herbs', 'shaved-radish', 'crispy-capers'] },
  thai: { label: 'Thai', methods: ['stir-fry', 'grill', 'skillet'], fats: ['coconut-oil', 'sesame-oil'], sauces: ['coconut-curry', 'lime-chili'], veg: ['green-beans', 'bok-choy', 'cabbage', 'bell-pepper'], textures: ['chili-crunch', 'fresh-herbs', 'avocado-slice'] },
  indian: { label: 'Indian', methods: ['skillet', 'braise', 'roast'], fats: ['ghee', 'coconut-oil'], sauces: ['coconut-curry', 'masala-yogurt'], veg: ['cauliflower', 'spinach', 'green-beans', 'eggplant'], textures: ['fresh-herbs'] },
  mexican: { label: 'Mexican', methods: ['skillet', 'grill', 'braise'], fats: ['avocado-oil', 'tallow'], sauces: ['chimichurri', 'lime-chili'], veg: ['bell-pepper', 'romaine', 'cherry-tomato', 'cauliflower'], textures: ['avocado-slice', 'fresh-herbs'] },
  italian: { label: 'Italian', methods: ['skillet', 'roast', 'grill'], fats: ['olive-oil', 'butter'], sauces: ['pesto', 'salsa-verde', 'cream-mushroom', 'brown-butter'], veg: ['zucchini', 'broccoli', 'arugula', 'mushroom', 'cherry-tomato'], textures: ['parmesan-crisp', 'fresh-herbs'] },
  greek: { label: 'Greek', methods: ['grill', 'roast', 'skillet'], fats: ['olive-oil'], sauces: ['lemon-oregano', 'garlic-yogurt'], veg: ['cucumber', 'cherry-tomato', 'zucchini', 'spinach'], textures: ['feta-crumble', 'cucumber-salad'] },
  japanese: { label: 'Japanese', methods: ['grill', 'skillet', 'steam', 'raw-cured'], fats: ['sesame-oil', 'avocado-oil'], sauces: ['sesame-tamari'], veg: ['bok-choy', 'cabbage', 'mushroom', 'asparagus'], textures: ['toasted-sesame', 'shaved-radish', 'chili-crunch'] },
  moroccan: { label: 'Moroccan', methods: ['braise', 'roast', 'grill'], fats: ['olive-oil', 'ghee'], sauces: ['charmoula', 'tahini-lemon'], veg: ['eggplant', 'cauliflower', 'zucchini', 'bell-pepper'], textures: ['fresh-herbs', 'feta-crumble'] },
  american: { label: 'American', methods: ['grill', 'skillet', 'roast', 'air-fry', 'slow-cook'], fats: ['butter', 'tallow'], sauces: ['herb-butter', 'chimichurri'], veg: ['broccoli', 'brussels', 'mushroom', 'kale', 'cauliflower'], textures: ['crispy-skin', 'avocado-slice'] },
};

// Breakfast templates. kind: 'egg' (cook eggs) · 'cold' (assemble, no cooking fat) · 'griddle' (pancakes).
// baseG = grams of the base; fats:[] means no cooking fat.
export const BREAKFAST_TEMPLATES = [
  { id: 'omelette', label: 'Omelette', kind: 'egg', base: 'eggs', baseG: 120, fats: ['butter', 'olive-oil'],
    fillers: ['spinach', 'mushroom', 'parmesan', 'feta', 'cheddar', 'mozzarella', 'avocado', 'scallion', 'bell-pepper', 'olives'], cuisines: ['french', 'levantine', 'italian'] },
  { id: 'shakshuka', label: 'Eggs in sauce', kind: 'egg', base: 'eggs', baseG: 120, fats: ['olive-oil'],
    fillers: ['cherry-tomato', 'bell-pepper', 'spinach', 'feta', 'eggplant', 'chili'], cuisines: ['levantine', 'mexican', 'moroccan'] },
  { id: 'scramble', label: 'Soft scramble', kind: 'egg', base: 'eggs', baseG: 120, fats: ['butter', 'heavy-cream'],
    fillers: ['smoked-salmon', 'scallion', 'cream-cheese', 'avocado', 'mushroom', 'cheddar'], cuisines: ['french', 'japanese'] },
  { id: 'frittata', label: 'Frittata', kind: 'egg', base: 'eggs', baseG: 130, fats: ['olive-oil', 'butter'],
    fillers: ['zucchini', 'mushroom', 'spinach', 'parmesan', 'cherry-tomato', 'bell-pepper', 'feta'], cuisines: ['italian', 'french', 'greek'] },
  { id: 'avocado-egg', label: 'Baked avocado egg', kind: 'egg', base: 'eggs', baseG: 100, fats: ['olive-oil'],
    fillers: ['avocado', 'cheddar', 'chili', 'scallion'], cuisines: ['american', 'mexican'] },
  { id: 'steak-eggs', label: 'Steak & eggs', kind: 'egg', base: 'eggs', baseG: 100, fats: ['butter', 'tallow'],
    fillers: ['ribeye', 'short-rib', 'mushroom', 'spinach'], cuisines: ['american', 'french'] },
  { id: 'yogurt-bowl', label: 'Yogurt bowl', kind: 'cold', base: 'greek-yogurt', baseG: 120, fats: [],
    fillers: ['raspberries', 'blackberries', 'strawberries', 'blueberries', 'almonds', 'walnuts', 'pecans', 'chia', 'coconut-flakes'], cuisines: ['greek', 'american'] },
  { id: 'cottage-bowl', label: 'Cottage cheese bowl', kind: 'cold', base: 'cottage-cheese', baseG: 150, fats: [],
    fillers: ['raspberries', 'blueberries', 'walnuts', 'almonds', 'cucumber', 'cherry-tomato'], cuisines: ['american', 'french'] },
  { id: 'chia-breakfast', label: 'Chia pudding', kind: 'cold', base: 'chia', baseG: 30, fats: [],
    fillers: ['coconut-milk', 'raspberries', 'blueberries', 'almond-butter', 'coconut-flakes', 'pecans'], cuisines: ['american', 'thai'] },
  { id: 'salmon-plate', label: 'Smoked salmon plate', kind: 'cold', base: 'smoked-salmon', baseG: 70, fats: [],
    fillers: ['cream-cheese', 'avocado', 'cucumber', 'capers', 'dill', 'scallion'], cuisines: ['french', 'japanese'] },
  { id: 'ricotta-bowl', label: 'Whipped ricotta bowl', kind: 'cold', base: 'ricotta', baseG: 120, fats: [],
    fillers: ['strawberries', 'blueberries', 'walnuts', 'almonds', 'dark-choc-90'], cuisines: ['italian', 'french'] },
  { id: 'pancakes', label: 'Almond pancakes', kind: 'griddle', base: 'almond-flour', baseG: 40, fats: ['butter'],
    fillers: ['raspberries', 'blueberries', 'pecans', 'coconut-flakes'], cuisines: ['american', 'french'] },
];

// Dessert archetypes. Each slot is a FIXED ingredient, a small choice set (oneOf),
// or any ingredient of a role — so the generated name always matches the bowl.
// `hero` marks the slot the name is built from; `name(hero)` produces the title.
export const DESSERT_TEMPLATES = [
  { id: 'berries-cream', label: 'Berries & cream',
    slots: [{ any: 'fruit', hero: true }, { oneOf: ['dessert-cream', 'mascarpone', 'cream-cheese'] }, { any: 'sweetener' }],
    name: (h) => `${h.name} & cream` },
  { id: 'chocolate-mousse', label: 'Dark chocolate mousse',
    slots: [{ oneOf: ['dark-choc-90', 'cocoa'], hero: true }, { oneOf: ['dessert-cream', 'mascarpone'] }, { any: 'sweetener' }],
    name: () => 'Dark chocolate mousse' },
  { id: 'chia-pudding', label: 'Chia pudding',
    slots: [{ fixed: 'chia' }, { oneOf: ['dessert-cream', 'mascarpone'] }, { any: 'sweetener' }, { any: 'fruit', hero: true }],
    name: (h) => `${h.name} chia pudding` },
  { id: 'fat-bomb', label: 'Fat bomb',
    slots: [{ oneOf: ['almond-butter', 'peanut-butter'], hero: true }, { oneOf: ['coconut-oil', 'coconut-flakes'] }, { any: 'sweetener' }],
    name: (h) => `${h.name} fat bomb` },
  { id: 'mug-cake', label: 'Almond mug cake',
    slots: [{ fixed: 'almond-flour' }, { fixed: 'dessert-egg' }, { any: 'sweetener' }, { oneOf: ['cocoa', 'dark-choc-90'] }],
    name: () => 'Chocolate almond mug cake' },
  { id: 'panna-cotta', label: 'Panna cotta',
    slots: [{ oneOf: ['dessert-cream', 'mascarpone'] }, { any: 'sweetener' }, { fixed: 'vanilla' }, { any: 'fruit', hero: true }],
    name: (h) => `${h.name} panna cotta` },
  { id: 'choc-bark', label: 'Chocolate bark',
    slots: [{ fixed: 'dark-choc-90' }, { any: 'texture', hero: true }, { any: 'sweetener' }],
    name: (h) => `Dark chocolate & ${h.name.toLowerCase()} bark` },
  { id: 'nut-butter-cup', label: 'Nut-butter cups',
    slots: [{ oneOf: ['almond-butter', 'peanut-butter'], hero: true }, { fixed: 'dark-choc-90' }, { any: 'sweetener' }],
    name: (h) => `${h.name} cups` },
  { id: 'avocado-pudding', label: 'Avocado chocolate pudding',
    slots: [{ fixed: 'avocado' }, { fixed: 'cocoa' }, { any: 'sweetener' }],
    name: () => 'Avocado chocolate pudding' },
  { id: 'berry-crumble', label: 'Berry crumble',
    slots: [{ any: 'fruit', hero: true }, { fixed: 'almond-flour' }, { fixed: 'butter' }, { any: 'sweetener' }],
    name: (h) => `${h.name} crumble` },
  { id: 'macaroons', label: 'Coconut macaroons',
    slots: [{ fixed: 'coconut-flakes' }, { fixed: 'dessert-egg' }, { any: 'sweetener' }],
    name: () => 'Coconut macaroons' },
  { id: 'whipped-ricotta', label: 'Whipped ricotta',
    slots: [{ fixed: 'ricotta' }, { any: 'fruit', hero: true }, { any: 'sweetener' }],
    name: (h) => `Whipped ricotta with ${h.name.toLowerCase()}` },
];
