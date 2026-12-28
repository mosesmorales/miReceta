import { Component, ElementRef, effect, input, viewChild } from '@angular/core';
import { Button } from '../../shared/ui/button';
import type { RowList } from './row-list';

/** Says what was moved to screen readers, and offers to undo what was removed. */
@Component({
  selector: 'app-row-feedback',
  imports: [Button],
  template: `
    <p class="sr-only" aria-live="polite">{{ list().announcement() }}</p>
    @if (list().removed(); as removed) {
      <div
        class="mt-3 flex flex-wrap items-center justify-between gap-x-3 rounded-(--radius-card) bg-primary/10 px-4"
      >
        <p class="min-w-0 wrap-anywhere">Quitaste: {{ removed.name }}.</p>
        <button #undo appButton type="button" variant="ghost" (click)="list().undoRemove()">
          Deshacer
        </button>
      </div>
    }
  `,
})
export class RowFeedback<T extends { key: number }> {
  readonly list = input.required<RowList<T>>();
  private readonly undo = viewChild<string, ElementRef<HTMLElement>>('undo', { read: ElementRef });

  constructor() {
    // The row that had the focus is gone.
    effect(() => {
      if (this.list().removed()) {
        this.undo()?.nativeElement.focus({ preventScroll: true });
      }
    });
  }
}
