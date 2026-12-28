import { toFractionParts } from '../fraction/fraction-parts';
import type { Unit } from './units';

/** The range the API accepts. */
export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 100;

/** Query param with the servings that someone chose, when they are not the ones of the recipe. */
export const SERVINGS_PARAM = 'porciones';

/** Reads the query param. Anything that is not a valid number of servings gives the recipe's own. */
export function readServings(param: string | null | undefined, ofRecipe: number): number {
  const servings = /^\d{1,3}$/.test(param ?? '') ? Number(param) : NaN;
  return servings >= MIN_SERVINGS && servings <= MAX_SERVINGS ? servings : ofRecipe;
}

/** The API keeps 3 decimals, so ⅓ arrives as 0.333. Without this, 12 times ⅓ would be 3.996. */
function restoreFraction(quantity: number): number {
  const { whole = 0, fraction } = toFractionParts(quantity) ?? {};
  const exact = fraction ? whole + fraction.numerator / fraction.denominator : quantity;
  return Math.abs(exact - quantity) < 0.001 ? exact : quantity;
}

/** The quantity of an ingredient for another number of servings. */
export function scaleQuantity(
  quantity: number,
  { from, to, unit }: { from: number; to: number; unit: Unit | null },
): number {
  if (from === to) {
    return quantity;
  }

  const scaled = (restoreFraction(quantity) * to) / from;
  // Nobody weighs 333.33 g.
  return (unit === 'g' || unit === 'ml') && scaled >= 10 ? Math.round(scaled) : scaled;
}
