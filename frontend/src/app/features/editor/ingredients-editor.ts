import { ChangeDetectorRef, Component, ElementRef, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { Button } from '../../shared/ui/button';
import { Control } from '../../shared/ui/field';
import { EditorIcon } from './icon';
import { UNITS, optionsOf } from './labels';
import { RecipeEditor } from './recipe-editor';
import { IngredientRow, MAX_INGREDIENTS, lacksName, newIngredient } from './recipe-form';
import { RowFeedback } from './row-feedback';
import { RowList } from './row-list';
import { RowOptions } from './row-options';
import { Sortable, SortableHandle, SortableItem } from './sortable';

@Component({
  selector: 'app-ingredients-editor',
  imports: [
    Button,
    Control,
    EditorIcon,
    FormField,
    RowFeedback,
    RowOptions,
    Sortable,
    SortableHandle,
    SortableItem,
  ],
  templateUrl: './ingredients-editor.html',
  styleUrl: './rows.css',
})
export class IngredientsEditor {
  protected readonly fields = inject(RecipeEditor).fields.ingredients;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly changes = inject(ChangeDetectorRef);

  protected readonly units = optionsOf(UNITS);
  protected readonly lacksName = lacksName;
  protected readonly max = MAX_INGREDIENTS;
  protected readonly list = new RowList<IngredientRow>(
    this.fields().value,
    ({ kind, name }) =>
      name.trim() || (kind === 'group' ? 'grupo sin nombre' : 'ingrediente nuevo'),
  );
  protected readonly isFull = computed(
    () => this.list.rows().filter(({ kind }) => kind === 'ingredient').length >= MAX_INGREDIENTS,
  );

  protected add(index = this.list.rows().length): void {
    if (!this.isFull()) {
      this.insert(index, newIngredient());
    }
  }

  protected addGroup(): void {
    this.insert(this.list.rows().length, newIngredient({ kind: 'group' }));
  }

  /** Enter goes to a new line, so that a whole list can be written without leaving the keyboard. */
  protected addBelow(event: Event, index: number): void {
    // Enter also accepts the suggestion of some keyboards.
    if (!(event as KeyboardEvent).isComposing) {
      event.preventDefault();
      this.add(index + 1);
    }
  }

  protected toggleNote(): void {
    const selected = this.list.selected();
    if (selected) {
      const hasNote = !selected.hasNote;
      this.list.rows.update((rows) =>
        rows.map((row) => (row.key === selected.key ? { ...row, hasNote } : row)),
      );
      this.list.optionsOpen.set(false);
      if (hasNote) {
        this.focus(`#ingredient-${selected.key} [data-note]`);
      }
    }
  }

  private insert(index: number, row: IngredientRow): void {
    this.list.insert(index, row);
    this.focus(`#ingredient-${row.key} [data-first]`);
  }

  /** Right away, inside the tap: otherwise the iPhone does not open its keyboard. */
  private focus(selector: string): void {
    this.changes.detectChanges();
    this.host.querySelector<HTMLElement>(selector)?.focus();
  }
}
