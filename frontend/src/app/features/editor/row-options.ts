import { Component, input } from '@angular/core';
import { Button } from '../../shared/ui/button';
import { Sheet } from '../../shared/ui/sheet';
import { EditorIcon } from './icon';
import type { RowList } from './row-list';

/** Everything that can be done to a row without dragging. The list adds its own options inside. */
@Component({
  selector: 'app-row-options',
  imports: [Button, EditorIcon, Sheet],
  template: `
    <app-sheet [heading]="heading()" [(open)]="list().optionsOpen">
      <div class="grid gap-3">
        <div class="grid grid-cols-2 gap-3">
          <button
            appButton
            type="button"
            variant="secondary"
            [disabled]="list().selectedIndex() <= 0"
            (click)="list().moveSelected(-1)"
          >
            <app-editor-icon name="up" />Subir
          </button>
          <button
            appButton
            type="button"
            variant="secondary"
            [disabled]="list().selectedIndex() === list().rows().length - 1"
            (click)="list().moveSelected(1)"
          >
            <app-editor-icon name="down" />Bajar
          </button>
        </div>
        <p class="text-center text-muted">
          Lugar {{ list().selectedIndex() + 1 }} de {{ list().rows().length }}
        </p>
        <ng-content />
        <button appButton type="button" variant="danger" (click)="list().removeSelected()">
          <app-editor-icon name="trash" />Quitar
        </button>
      </div>
    </app-sheet>
  `,
})
export class RowOptions<T extends { key: number }> {
  readonly list = input.required<RowList<T>>();
  readonly heading = input.required<string>();
}
