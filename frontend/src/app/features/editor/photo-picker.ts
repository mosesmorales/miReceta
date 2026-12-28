import { Component, inject, output } from '@angular/core';
import { PhotoButton } from './photo-button';
import { RecipeEditor } from './recipe-editor';
import { UploadList } from './upload-list';

/** Chooses one photo of the recipe, or uploads a new one. */
@Component({
  selector: 'app-photo-picker',
  imports: [PhotoButton, UploadList],
  template: `
    @if (images().length) {
      <ul class="mb-4 grid grid-cols-3 gap-3">
        @for (image of images(); track image.id) {
          <li>
            <button
              type="button"
              class="block w-full cursor-pointer overflow-hidden rounded-2xl"
              (click)="chosen.emit(image.id)"
            >
              <img
                class="aspect-square w-full object-cover"
                [src]="image.url_small"
                [alt]="'Usar la foto ' + ($index + 1)"
              />
            </button>
          </li>
        }
      </ul>
    } @else {
      <p class="mb-4 text-muted">Esta receta todavía no tiene fotos.</p>
    }
    <app-upload-list class="mb-4 block" />
    <app-photo-button (uploaded)="choose($event)" />
  `,
})
export class PhotoPicker {
  readonly chosen = output<string>();
  protected readonly images = inject(RecipeEditor).images;

  protected choose([id]: string[]): void {
    if (id) {
      this.chosen.emit(id);
    }
  }
}
