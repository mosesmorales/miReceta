import { Component } from '@angular/core';

/** Pantry shelves for `<app-jar>`: two jars per row on a phone, full shelves on desktop. */
@Component({
  selector: 'app-shelf',
  template: '<ng-content />',
  host: { role: 'list' },
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(50%, 11rem), 1fr));
      row-gap: 1.5rem;
      overflow-x: clip;
      border-radius: 0.5rem;
    }
  `,
})
export class Shelf {}
