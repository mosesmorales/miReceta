import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoryIcon } from '../../shared/recipe/category-icon';
import { formatMinutes, formatSeconds } from '../../shared/recipe/duration';
import { IngredientLine } from '../../shared/recipe/ingredient-line';
import { CATEGORIES, DIFFICULTIES } from '../../shared/recipe/labels';
import {
  MAX_SERVINGS,
  MIN_SERVINGS,
  SERVINGS_PARAM,
  readServings,
} from '../../shared/recipe/servings';
import { WindowLight } from '../../shared/scene/window-light';
import { Button } from '../../shared/ui/button';
import { Jar } from '../../shared/ui/jar';
import { RecipeContent, groupIngredients, otherPhotos, photoSources } from './recipe-content';
import { RecipeIcon } from './recipe-icon';

/**
 * A recipe to read and print, the same for its owner and for whoever has the link. What each page
 * adds goes inside: `[recipeCorner]` next to the title and the rest below the description.
 */
@Component({
  selector: 'app-recipe-view',
  imports: [Button, CategoryIcon, IngredientLine, Jar, RecipeIcon, WindowLight],
  templateUrl: './recipe-view.html',
  styleUrls: ['./recipe-view.css', './recipe-print.css'],
})
export class RecipeView {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly recipe = input.required<RecipeContent>();
  /** Only the photo and the title are known; the rest is on its way. */
  readonly pending = input(false);

  protected readonly minServings = MIN_SERVINGS;
  protected readonly maxServings = MAX_SERVINGS;
  protected readonly formatSeconds = formatSeconds;
  protected readonly photoSources = photoSources;

  protected readonly title = computed(() => this.recipe().title || 'Receta sin título');
  protected readonly groups = computed(() => groupIngredients(this.recipe().ingredients));
  protected readonly gallery = computed(() => otherPhotos(this.recipe()));
  protected readonly category = computed(() => {
    const { category } = this.recipe();
    return category && { id: category, name: CATEGORIES[category] };
  });
  protected readonly facts = computed(() => {
    const { difficulty, prep_minutes: prep, cook_minutes: cook } = this.recipe();
    return [
      { name: 'Dificultad', value: difficulty && DIFFICULTIES[difficulty] },
      { name: 'Preparación', value: prep && formatMinutes(prep) },
      { name: 'Cocción', value: cook && formatMinutes(cook) },
      { name: 'En total', value: prep && cook && formatMinutes(prep + cook) },
    ].filter((fact) => fact.value);
  });

  /** Kept in the address, so that it survives a reload and the trip to the cooking mode. */
  protected readonly servings = linkedSignal(() =>
    readServings(this.params().get(SERVINGS_PARAM), this.recipe().servings),
  );

  protected changeServings(servings: number): void {
    if (servings < MIN_SERVINGS || servings > MAX_SERVINGS) {
      return;
    }
    this.servings.set(servings);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [SERVINGS_PARAM]: servings === this.recipe().servings ? null : servings },
      queryParamsHandling: 'merge',
      replaceUrl: true,
      scroll: 'manual',
    });
  }
}
