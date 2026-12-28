import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { RecipeEditor, asApiError } from './recipe-editor';
import { MAX_PHOTOS } from './recipe-form';
import { UnreadablePhotoError, shrinkPhoto } from './shrink-photo';

export interface Upload {
  key: number;
  file: File;
  /** Temporary address of the file, to show it while it uploads. */
  preview: string;
  /** Empty while it uploads. */
  error: string;
  /** Trying again only helps when the file is fine. */
  canRetry: boolean;
}

let nextKey = 0;

/** Photos on their way to the API, one at a time and in the order they were chosen. */
@Service({ autoProvided: false })
export class PhotoUploads {
  private readonly api = inject(ApiClient);
  private readonly editor = inject(RecipeEditor);

  private readonly list = signal<Upload[]>([]);
  readonly uploads = this.list.asReadonly();
  readonly uploading = computed(() => this.list().some(({ error }) => !error));
  readonly room = computed(() =>
    Math.max(
      0,
      MAX_PHOTOS - this.editor.images().length - this.list().filter(({ error }) => !error).length,
    ),
  );

  private last: Promise<unknown> = Promise.resolve();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clear());
  }

  /** Uploads the photos that fit. Gives the id of each one that arrived. */
  add(files: readonly File[]): Promise<string[]> {
    const uploads = files.slice(0, this.room()).map((file) => ({
      key: nextKey++,
      file,
      preview: URL.createObjectURL(file),
      error: '',
      canRetry: false,
    }));
    this.list.update((list) => [...list, ...uploads]);
    return this.queue(uploads);
  }

  retry(upload: Upload): Promise<string[]> {
    if (this.room() === 0) {
      return Promise.resolve([]);
    }
    this.change(upload, { error: '' });
    return this.queue([upload]);
  }

  dismiss(upload: Upload): void {
    URL.revokeObjectURL(upload.preview);
    this.list.update((list) => list.filter(({ key }) => key !== upload.key));
  }

  /** Forgets everything, because another recipe opens. */
  clear(): void {
    this.list().forEach((upload) => this.dismiss(upload));
  }

  private async queue(uploads: Upload[]): Promise<string[]> {
    const ids: string[] = [];
    for (const upload of uploads) {
      const result = this.last.then(() => this.upload(upload));
      this.last = result.catch(() => undefined);
      const id = await result;
      if (id) {
        ids.push(id);
      }
    }
    return ids;
  }

  private async upload(upload: Upload): Promise<string | null> {
    const isActive = () => this.list().some(({ key }) => key === upload.key);
    if (!isActive()) {
      return null;
    }

    try {
      const photo = await shrinkPhoto(upload.file);
      const recipe = await this.editor.ensureDraft();
      const body = new FormData();
      body.append('image', photo, 'foto.jpg');
      const { data } = await this.api.post('/recipes/{recipe}/images', { path: { recipe }, body });
      if (!isActive()) {
        return null;
      }
      this.editor.addImage(data);
      this.dismiss(upload);
      return data.id;
    } catch (error) {
      if (error instanceof UnreadablePhotoError) {
        this.change(upload, {
          error: 'No pudimos abrir este archivo. Usa una foto JPG, PNG o WebP.',
          canRetry: false,
        });
      } else {
        const failure = asApiError(error);
        const [reason = failure.message] = Object.values(failure.fieldErrors);
        this.change(upload, { error: reason, canRetry: true });
      }
      return null;
    }
  }

  private change(upload: Upload, changes: Partial<Upload>): void {
    this.list.update((list) =>
      list.map((other) => (other.key === upload.key ? { ...other, ...changes } : other)),
    );
  }
}
