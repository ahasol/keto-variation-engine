// Net-carb math. The single place carbs are computed — transparent and testable.
//
//   net carbs (per 100g) = max(0, totalCarb - fiber - sugarAlcohol)
//
// Sugar alcohols (erythritol, allulose, etc.) are subtracted because they have
// negligible glycemic impact — which is why keto desserts can taste sweet at ~0 net carb.

import { ingredient } from '../data/ingredients.mjs';

export function netCarbPer100(per100) {
  const { carb = 0, fiber = 0, sa = 0 } = per100;
  return Math.max(0, carb - fiber - sa);
}

/** Macros for a given gram amount of an ingredient. */
export function macrosFor(id, grams) {
  const { per100 } = ingredient(id);
  const k = grams / 100;
  return {
    kcal: per100.kcal * k,
    fat: per100.fat * k,
    protein: per100.protein * k,
    netCarbs: netCarbPer100(per100) * k,
  };
}

/** Sum macros across a list of { id, grams } line items. */
export function sumMacros(items) {
  return items.reduce(
    (acc, { id, grams }) => {
      const m = macrosFor(id, grams);
      acc.kcal += m.kcal;
      acc.fat += m.fat;
      acc.protein += m.protein;
      acc.netCarbs += m.netCarbs;
      return acc;
    },
    { kcal: 0, fat: 0, protein: 0, netCarbs: 0 }
  );
}

export function round(macros) {
  return {
    kcal: Math.round(macros.kcal),
    fat: Math.round(macros.fat),
    protein: Math.round(macros.protein),
    netCarbs: Math.round(macros.netCarbs * 10) / 10,
  };
}
