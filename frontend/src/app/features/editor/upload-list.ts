import { Component, inject } from '@angular/core';
import { Button } from '../../shared/ui/button';
import { PhotoUploads } from './photo-uploads';

/** The photos that are still uploading and the ones that failed. */
@Component({
  selector: 'app-upload-list',
  imports: [Button],
  template: `
    <ul class="grid gap-3" aria-live="polite">
      @for (upload of uploads.uploads(); track upload.key) {
        <li class="flex items-center gap-3 rounded-(--radius-card) bg-primary/10 p-2">
          <img class="size-16 shrink-0 rounded-xl object-cover" [src]="upload.preview" alt="" />
          <div class="min-w-0 flex-1">
            @if (upload.error) {
              <p class="font-bold text-danger">{{ upload.error }}</p>
              <div class="flex flex-wrap">
                @if (upload.canRetry) {
                  <button
                    appButton
                    type="button"
                    variant="ghost"
                    class="-ml-4"
                    (click)="uploads.retry(upload)"
                  >
                    Reintentar
                  </button>
                }
                <button
                  appButton
                  type="button"
                  variant="ghost"
                  class="-ml-4"
                  (click)="uploads.dismiss(upload)"
                >
                  Quitar
                </button>
              </div>
            } @else {
              <p>Subiendo foto…</p>
            }
          </div>
          @if (!upload.error) {
            <span
              class="mr-3 size-6 shrink-0 animate-spin rounded-full border-3 border-primary border-t-transparent"
              aria-hidden="true"
            ></span>
          }
        </li>
      }
    </ul>
  `,
})
export class UploadList {
  protected readonly uploads = inject(PhotoUploads);
}
