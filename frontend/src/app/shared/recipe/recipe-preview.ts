import { Service, signal } from '@angular/core';
import type { Category } from './labels';

/** What the pantry already knows about a recipe before its page asks for the rest. */
export interface RecipePreview {
  id: string;
  title: string;
  category: Category | null;
  theme_id: string | null;
  font_id: string | null;
  servings: number;
  prep_minutes: number | null;
  cook_minutes: number | null;
  cover_image: { url_small: string; url_large: string; width: number; height: number } | null;
}

/**
 * The recipe being opened. Its page shows the photo and the title at once, so the photo of the
 * jar can grow into the cover without waiting for the API.
 */
@Service()
export class OpeningRecipe {
  private readonly current = signal<RecipePreview | null>(null);

  readonly preview = this.current.asReadonly();

  open(recipe: RecipePreview): void {
    this.current.set(recipe);
  }
}
