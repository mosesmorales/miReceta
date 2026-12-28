import { Component, computed, input } from '@angular/core';

/** Decorative sticker. Each theme brings three; screen readers skip them. */
@Component({
  selector: 'app-sticker',
  template: '',
  host: {
    class: 'inline-block size-16 bg-contain bg-center bg-no-repeat',
    'aria-hidden': 'true',
    '[style.background-image]': 'image()',
  },
  styles: `
    :host {
      filter: drop-shadow(0 2px 2px var(--shadow));
    }
  `,
})
export class Sticker {
  readonly kind = input<1 | 2 | 3>(1);
  protected readonly image = computed(() => `var(--sticker-${this.kind()})`);
}
