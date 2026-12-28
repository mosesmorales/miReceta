import { Component, input, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FONTS, type FontId } from './fonts';

let nextId = 0;

/**
 * Lets the person choose a pairing. Each name is written in its own title font, so showing the
 * picker downloads the 6 title fonts. Works with `[(value)]` and with `[formField]`.
 */
@Component({
  selector: 'app-font-picker',
  templateUrl: './font-picker.html',
  styleUrl: './font-picker.css',
})
export class FontPicker implements FormValueControl<FontId | null> {
  readonly value = model<FontId | null>(null);
  readonly disabled = input(false);
  readonly legend = input('Letra');
  /** Tells the form that the person already visited this field. */
  readonly touch = output<void>();

  protected readonly fonts = FONTS;
  /** Radios with the same name are one group, so two pickers on a page need different names. */
  protected readonly groupName = `font-picker-${nextId++}`;
}
