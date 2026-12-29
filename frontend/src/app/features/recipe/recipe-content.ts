import type { Operation, SuccessBody } from '../../core/api/api-types';
import type { RecipePreview } from '../../shared/recipe/recipe-preview';

export type Recipe = SuccessBody<Operation<'/recipes/{recipe}', 'get'>>['data'];
export type SharedRecipe = SuccessBody<Operation<'/shared/{token}', 'get'>>['data'];
export type Photo = SharedRecipe['images'][number];

/** What the page shows. It is what a shared recipe has: nothing about the account. */
export type RecipeContent = Omit<SharedRecipe, 'theme_id' | 'font_id'>;

/** Turns the ids of the photos into the photos. */
export function toContent(recipe: Recipe): RecipeContent {
  const photo = (id: string | null) => recipe.images.find((image) => image.id === id) ?? null;

  return {
    ...recipe,
    cover_image: photo(recipe.cover_image_id),
    steps: recipe.steps.map(({ text, timer_seconds, image_id }) => ({
      text,
      timer_seconds,
      image: photo(image_id),
    })),
  };
}

/** What can be shown before the API answers. */
export function previewContent(preview: RecipePreview): RecipeContent {
  return { ...preview, description: '', difficulty: null, ingredients: [], steps: [], images: [] };
}

/** The photos that are not already the cover or part of a step. */
export function otherPhotos({ images, cover_image, steps }: RecipeContent): Photo[] {
  const shown = new Set([cover_image, ...steps.map((step) => step.image)].map((p) => p?.url_large));
  return images.filter((photo) => !shown.has(photo.url_large));
}

export interface IngredientGroup {
  name: string | null;
  ingredients: RecipeContent['ingredients'];
}

/** Gathers the ingredients that follow each other under the same group. */
export function groupIngredients(ingredients: RecipeContent['ingredients']): IngredientGroup[] {
  const groups: IngredientGroup[] = [];
  for (const ingredient of ingredients) {
    const last = groups.at(-1);
    if (last && last.name === ingredient.group_name) {
      last.ingredients.push(ingredient);
    } else {
      groups.push({ name: ingredient.group_name, ingredients: [ingredient] });
    }
  }
  return groups;
}

const SMALL_SIDE = 480;

/** Lets the browser choose between the two sizes of a photo. */
export function photoSources({ url_small, url_large, width, height }: Photo): string {
  const smallWidth = Math.round(width * Math.min(1, SMALL_SIDE / Math.max(width, height)));
  return smallWidth < width
    ? `${url_small} ${smallWidth}w, ${url_large} ${width}w`
    : `${url_large} ${width}w`;
}
