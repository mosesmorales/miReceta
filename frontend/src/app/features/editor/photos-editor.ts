import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Button } from '../../shared/ui/button';
import { Notice } from '../../shared/ui/notice';
import { Sheet } from '../../shared/ui/sheet';
import { EditorIcon } from './icon';
import { PhotoButton } from './photo-button';
import { RecipeEditor, asApiError } from './recipe-editor';
import { UploadList } from './upload-list';

/** Gallery of the recipe: upload, choose the cover and delete. */
@Component({
  selector: 'app-photos-editor',
  imports: [Button, EditorIcon, Notice, PhotoButton, Sheet, UploadList],
  templateUrl: './photos-editor.html',
  styleUrl: './photos-editor.css',
})
export class PhotosEditor {
  private readonly editor = inject(RecipeEditor);
  protected readonly images = this.editor.images;
  protected readonly coverId = computed(() => this.editor.model().coverImageId);

  private readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() =>
    this.images().find(({ id }) => id === this.selectedId()),
  );
  protected readonly open = signal(false);
  /** Deleting a photo cannot be undone, so it asks first. */
  protected readonly confirming = linkedSignal({ source: this.open, computation: () => false });
  protected readonly deleting = signal(false);
  protected readonly error = signal('');

  protected select(id: string): void {
    this.selectedId.set(id);
    this.error.set('');
    this.open.set(true);
  }

  protected useAsCover(coverImageId: string): void {
    this.editor.model.update((model) => ({ ...model, coverImageId }));
    this.open.set(false);
  }

  protected async delete(id: string): Promise<void> {
    this.deleting.set(true);
    this.error.set('');
    try {
      await this.editor.deleteImage(id);
      this.open.set(false);
    } catch (error) {
      this.error.set(asApiError(error).message);
    } finally {
      this.deleting.set(false);
    }
  }
}
