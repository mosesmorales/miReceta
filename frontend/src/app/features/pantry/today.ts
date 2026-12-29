import type { RecipeSummary } from './pantry-recipes';

/** With fewer recipes, the suggestion would only repeat what is already in sight. */
const MIN_RECIPES = 3;
const DAY = 24 * 60 * 60 * 1000;

/** One of the recipes with a photo: another one each day, and the same one all day. */
export function pickForToday(recipes: RecipeSummary[], now: Date): RecipeSummary | null {
  const candidates = recipes.filter((recipe) => recipe.title && recipe.cover_image);
  if (candidates.length < MIN_RECIPES) {
    return null;
  }
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY);
  return candidates[day % candidates.length];
}
