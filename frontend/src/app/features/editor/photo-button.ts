import { Component, ElementRef, computed, inject, output, viewChild } from '@angular/core';
import { Button } from '../../shared/ui/button';
import { EditorIcon } from './icon';
import { PhotoUploads } from './photo-uploads';
import { MAX_PHOTOS } from './recipe-form';

/** Chooses photos from the device, or takes them with the camera, and uploads them. */
@Component({
  selector: 'app-photo-button',
  imports: [Button, EditorIcon],
  template: `
    <input #file type="file" accept="image/*" multiple hidden (change)="upload()" />
    <button
      appButton
      type="button"
      variant="secondary"
      [disabled]="isFull()"
      (click)="file.click()"
    >
      <app-editor-icon name="photo" />Subir fotos
    </button>
    @if (isFull()) {
      <p class="mt-2 text-muted">Llegaste al tope de {{ max }} fotos.</p>
    }
  `,
})
export class PhotoButton {
  /** Ids of the photos that arrived. */
  readonly uploaded = output<string[]>();

  private readonly uploads = inject(PhotoUploads);
  private readonly file = viewChild.required<ElementRef<HTMLInputElement>>('file');
  protected readonly max = MAX_PHOTOS;
  protected readonly isFull = computed(() => this.uploads.room() === 0);

  protected async upload(): Promise<void> {
    const input = this.file().nativeElement;
    const files = [...(input.files ?? [])];
    // Without this, choosing the same photo again would do nothing.
    input.value = '';
    this.uploaded.emit(await this.uploads.add(files));
  }
}
