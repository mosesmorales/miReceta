import { Component, computed, input } from '@angular/core';
import { Category } from './labels';

/** Each drawing has the shape that takes the color of the theme and the lines on top of it. */
const DRAWINGS: Record<Category, { fill: string; lines: string }> = {
  desayuno: {
    fill: 'M16 12.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9Z',
    lines:
      'M9 9c3-4 8-4 10-1.500 2 2 6 1.500 7.500 5.500s-1.500 6-2 9c-.7 4-6 5.500-9 3.500-2.500-1.600-6-.5-8.500-3.500-3-3.600-.5-9.500 2-13ZM16 12.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9Z',
  },
  comida: {
    fill: 'M4 16h24c0 6-4.500 10-9 11h-6c-4.500-1-9-5-9-11Z',
    lines:
      'M3 16h26M4 16c0 6 4.500 10 9 11h6c4.500-1 9-5 9-11M11 12c-2-2 1.500-3 0-5.500M16.500 12c-2-2 1.500-3 0-5.500M22 12c-2-2 1.500-3 0-5.500',
  },
  cena: {
    fill: 'M5 22a11 11 0 0 1 22 0Z',
    lines:
      'M3 22h26M5 22a11 11 0 0 1 22 0M16 11V8.500M14 8.500h4M6 26h20M10 18.500a7 7 0 0 1 4-3.700',
  },
  postre: {
    fill: 'M5 17h22v4H5z',
    lines: 'M5 26V14l17-6c3 1 5 3 5 6v12zM5 14h22M5 17h22M5 21h22M19 6.500a2 2 0 1 0 0-.1',
  },
  pan: {
    fill: 'M4 17c0-5 5.500-8 12-8s12 3 12 8c0 3-1.500 5-3.500 6h-17C5.500 22 4 20 4 17Z',
    lines:
      'M4 17c0-5 5.500-8 12-8s12 3 12 8c0 3-1.500 5-3.500 6h-17C5.500 22 4 20 4 17ZM11 12.500l-2 5M17 12l-2 5.500M23 12.500l-2 5',
  },
  bebida: {
    fill: 'M9.700 15h12.600L21 27H11z',
    lines: 'M9 9h14l-2 18H11zM9.700 15h12.600M16 9l2-5h4M13 19v.1M17 22v.1',
  },
  salsa: {
    fill: 'M6 20c0-3 2-5 5-5 6 0 11-1 14-6 2 9-3 17-12 17-4 0-7-2-7-6Z',
    lines:
      'M6 20c0-3 2-5 5-5 6 0 11-1 14-6 2 9-3 17-12 17-4 0-7-2-7-6ZM25 9c-1-1.500-1-3 .5-4.500M21.500 11.500c1.500-1.500 3-2.500 3.500-2.500',
  },
  botana: {
    fill: 'M16 6 27 23c-6 3-16 3-22 0Z',
    lines:
      'M16 6 27 23c-6 3-16 3-22 0ZM15 12v.1M12.500 18v.1M18.500 16.500v.1M17 21v.1M21.500 21v.1',
  },
};

/** Little drawing of a category. Decoration: its name is always next to it. */
@Component({
  selector: 'app-category-icon',
  template: `
    <svg viewBox="0 0 32 32">
      <path class="fill" [attr.d]="drawing().fill" />
      <path class="lines" [attr.d]="drawing().lines" />
    </svg>
  `,
  host: { class: 'inline-block size-8 shrink-0', 'aria-hidden': 'true' },
  styles: `
    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .fill {
      fill: var(--accent);
      opacity: 0.45;
      translate: 1.5px 1.5px;
    }

    .lines {
      stroke: currentColor;
      stroke-width: 1.5;
    }
  `,
})
export class CategoryIcon {
  readonly category = input.required<Category>();
  protected readonly drawing = computed(() => DRAWINGS[this.category()]);
}
