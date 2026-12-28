import { Component, effect, ElementRef, input, model, viewChild } from '@angular/core';

let nextId = 0;

/**
 * Modal sheet: rises from the bottom on a phone and sits in the middle on larger screens.
 * The native dialog keeps the focus inside, closes with Escape and gives the focus back.
 */
@Component({
  selector: 'app-sheet',
  templateUrl: './sheet.html',
  styleUrl: './sheet.css',
})
export class Sheet {
  readonly heading = input.required<string>();
  readonly open = model(false);

  protected readonly headingId = `sheet-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) dialog.showModal();
      if (!this.open() && dialog.open) dialog.close();
    });
  }
}
