import { booleanAttribute, Component, computed, input } from '@angular/core';

export type StickerKind = 1 | 2 | 3;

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
  readonly kind = input<StickerKind>(1);
  /** The drawing for the front of a jar, which a theme can make different from its stickers. */
  readonly onJar = input(false, { transform: booleanAttribute });
  protected readonly image = computed(
    () => `var(--${this.onJar() ? 'jar-art' : 'sticker'}-${this.kind()})`,
  );
}
