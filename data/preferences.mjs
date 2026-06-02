// Personal preferences that shape what the engine will and won't suggest.
//
// EXCLUDED: ingredient ids that must NEVER appear — not in any generated meal,
// not in the fridge picker, nowhere. Add an id to remove it everywhere; delete
// it to allow it back. (ids are defined in data/ingredients.mjs)
export const EXCLUDED = new Set([
  'bacon',
  'pork-chop',
]);
