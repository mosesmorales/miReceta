import { Component, computed, input } from '@angular/core';
import { toFractionParts } from './fraction-parts';

const WHOLE_FORMAT = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const DECIMAL_FORMAT = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });
const SMALL_FORMAT = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 });

/**
 * Shows a quantity the way a recipe writes it: 1.5 as 1½, 0.333 as ⅓.
 * It draws every fraction the same way, because the site's fonts lack ⅓ and ⅔.
 * What is not a kitchen fraction stays as a decimal: 1.35.
 *
 *     <app-fraction [value]="ingredient.quantity" />
 */
@Component({
  selector: 'app-fraction',
  template: `
    @let view = parts();
    @if (view === null) {
      {{ decimal() }}
    } @else if (view.fraction; as fraction) {
      <span class="sr-only">{{ spoken() }}</span>
      <span class="drawn" aria-hidden="true"
        >{{ whole() }}<span class="numerator">{{ fraction.numerator }}</span
        ><span class="slash">⁄</span
        ><span class="denominator">{{ fraction.denominator }}</span></span
      >
    } @else {
      {{ whole() }}
    }
  `,
  styles: `
    :host,
    .drawn {
      white-space: nowrap;
    }

    .numerator,
    .denominator {
      font-size: 0.62em;
      line-height: 0;
      position: relative;
    }

    .numerator {
      top: -0.55em;
      margin-inline-start: 0.1em;
    }

    .denominator {
      top: 0.1em;
    }

    .slash {
      /* One font for all, so the stroke looks the same whatever the recipe uses. */
      font-family: system-ui, sans-serif;
      font-weight: 400;
      line-height: 0;
      margin-inline: -0.06em;
    }
  `,
})
export class Fraction {
  readonly value = input.required<number>();

  protected readonly parts = computed(() => toFractionParts(this.value()));
  protected readonly whole = computed(() => {
    const parts = this.parts();
    return parts && (parts.whole > 0 || !parts.fraction) ? WHOLE_FORMAT.format(parts.whole) : '';
  });
  protected readonly spoken = computed(() => {
    const words = this.parts()?.fraction?.words ?? '';
    return this.whole() ? `${this.whole()} y ${words}` : words;
  });
  protected readonly decimal = computed(() =>
    (this.value() < 0.1 ? SMALL_FORMAT : DECIMAL_FORMAT).format(this.value()),
  );
}
