import { Component, signal } from '@angular/core';
import { FontPicker } from '../../shared/fonts/font-picker';
import { FontId } from '../../shared/fonts/fonts';
import { Button } from '../../shared/ui/button';
import { EmptyState } from '../../shared/ui/empty-state';
import { Control, Field } from '../../shared/ui/field';
import { Jar } from '../../shared/ui/jar';
import { Notice } from '../../shared/ui/notice';
import { Sheet } from '../../shared/ui/sheet';
import { Shelf } from '../../shared/ui/shelf';
import { Sticker } from '../../shared/ui/sticker';
import { ThemeId, THEMES } from '../../shared/ui/themes';
import { PANCAKES, SOUP } from './sample-photos';

/** Internal page: every base component in every theme. */
@Component({
  selector: 'app-styleguide-page',
  imports: [Button, Control, EmptyState, Field, FontPicker, Jar, Notice, Sheet, Shelf, Sticker],
  templateUrl: './styleguide-page.html',
  styleUrl: './styleguide-page.css',
})
export class StyleguidePage {
  protected readonly themes = THEMES;
  protected readonly theme = signal<ThemeId>('aesthetic');
  protected readonly font = signal<FontId | null>('elegante');
  protected readonly sheetOpen = signal(false);
  protected readonly noticeVisible = signal(true);

  protected readonly colors = [
    { name: 'Fondo', variable: '--bg' },
    { name: 'Superficie', variable: '--surface' },
    { name: 'Texto', variable: '--text' },
    { name: 'Texto tenue', variable: '--text-muted' },
    { name: 'Principal', variable: '--primary' },
    { name: 'Error', variable: '--danger' },
    { name: 'Acento', variable: '--accent' },
    { name: 'Adorno', variable: '--decor' },
  ];

  protected readonly jars = signal([
    { name: 'Hot cakes de la abuela', photo: PANCAKES, favorite: true },
    { name: 'Mermelada de fresa', photo: null, favorite: false },
    { name: 'Sopa de tortilla', photo: SOUP, favorite: false },
    { name: 'Pastel de tres leches con fresas y crema batida', photo: null, favorite: true },
    { name: 'Agua de jamaica', photo: null, favorite: false },
  ]);

  protected choose(theme: (typeof THEMES)[number]) {
    this.theme.set(theme.id);
    this.font.set(theme.font);
  }

  protected toggleFavorite(name: string) {
    this.jars.update((jars) =>
      jars.map((jar) => (jar.name === name ? { ...jar, favorite: !jar.favorite } : jar)),
    );
  }
}
