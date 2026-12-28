import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Shelf } from './shelf';
import { Sticker, StickerKind } from './sticker';

/** A recipe as a preserve jar: photo behind the glass, title on the label, cloth over the lid. */
@Component({
  selector: 'app-jar',
  imports: [RouterLink, Sticker],
  templateUrl: './jar.html',
  styleUrls: ['./jar.css', './jar-glass.css'],
  host: {
    '[attr.role]': 'shelf ? "listitem" : null',
    '[class.on-shelf]': 'shelf',
  },
})
export class Jar {
  protected readonly shelf = inject(Shelf, { optional: true });

  readonly name = input.required<string>();
  readonly link = input<string | readonly unknown[]>();
  readonly photo = input<string | null>();
  /** Theme of this recipe, when it is not the one of the account. */
  readonly theme = input<string | null>(null);
  /** Leave it out to hide the heart. */
  readonly favorite = input<boolean>();
  /** Jars without a photo take turns with the fillings of the theme, always the same for a name. */
  protected readonly kind = computed(() => {
    const sum = [...this.name()].reduce((total, letter) => total + letter.codePointAt(0)!, 0);
    return ((sum % 3) + 1) as StickerKind;
  });
  readonly favoriteToggle = output();
}
