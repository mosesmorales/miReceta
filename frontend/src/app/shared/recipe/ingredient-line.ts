import { Component, computed, input } from '@angular/core';
import { Fraction } from '../fraction/fraction';
import { scaleQuantity } from './servings';
import { Unit, unitName } from './units';

export interface Ingredient {
  name: string;
  quantity: number | null;
  unit: Unit | null;
  note: string | null;
}

/**
 * One ingredient for the servings being cooked: "1½ tazas Harina de trigo, cernida".
 *
 *     <app-ingredient-line [ingredient]="ingredient" [from]="recipe.servings" [to]="servings()" />
 */
@Component({
  selector: 'app-ingredient-line',
  imports: [Fraction],
  template: `
    @if (quantity() !== null) {
      <b class="whitespace-nowrap"
        ><app-fraction [value]="quantity()!" />{{ unit() ? ' ' + unit() : '' }}</b
      >
    }
    {{ ingredient().name }}
    @if (details()) {
      <span class="text-muted">({{ details() }})</span>
    }
  `,
})
export class IngredientLine {
  readonly ingredient = input.required<Ingredient>();
  /** Servings the recipe was written for. */
  readonly from = input.required<number>();
  /** Servings being cooked. */
  readonly to = input.required<number>();

  protected readonly quantity = computed(() => {
    const { quantity, unit } = this.ingredient();
    return quantity === null || unit === 'al gusto'
      ? null
      : scaleQuantity(quantity, { from: this.from(), to: this.to(), unit });
  });
  protected readonly unit = computed(() => {
    const { unit } = this.ingredient();
    const quantity = this.quantity();
    return unit && quantity !== null ? unitName(unit, quantity) : '';
  });
  /** A unit without a quantity still says something: "Sal (al gusto)", "Canela (pizca)". */
  protected readonly details = computed(() => {
    const { unit, note } = this.ingredient();
    return [this.quantity() === null ? unit : null, note].filter(Boolean).join(', ');
  });
}
