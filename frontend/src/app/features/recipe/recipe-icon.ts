import { Component, computed, input } from '@angular/core';

const PATHS = {
  heart:
    'M12 20.500C5 15.500 2.500 12 2.500 8.500a4.900 4.900 0 0 1 9.500-1.700 4.900 4.900 0 0 1 9.500 1.700c0 3.500-2.500 7-9.500 12Z',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 9v4l2 2M9 2h6',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  pot: 'M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM2 10h20M8 6V3M12 6V3M16 6V3',
  pencil: 'm4 20 1-5L16 4l4 4L9 19z',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  more: 'M5 12v.01M12 12v.01M19 12v.01',
  print: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
} as const;

/** Outline icon. It is decoration: the text or button around it says what it means. */
@Component({
  selector: 'app-recipe-icon',
  template: '<svg viewBox="0 0 24 24"><path [attr.d]="path()" /></svg>',
  host: {
    class: 'inline-block size-6 shrink-0',
    'aria-hidden': 'true',
    '[class.filled]': 'filled()',
  },
  styles: `
    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: var(--icon-stroke, 2.25);
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    :host(.filled) svg {
      fill: currentColor;
    }
  `,
})
export class RecipeIcon {
  readonly name = input.required<keyof typeof PATHS>();
  readonly filled = input(false);
  protected readonly path = computed(() => PATHS[this.name()]);
}
