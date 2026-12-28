import { ChangeDetectorRef, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { Button } from '../../shared/ui/button';
import { Control } from '../../shared/ui/field';
import { Sheet } from '../../shared/ui/sheet';
import { EditorIcon } from './icon';
import { PhotoPicker } from './photo-picker';
import { RecipeEditor } from './recipe-editor';
import { MAX_STEPS, StepRow, lacksText, newStep } from './recipe-form';
import { RowFeedback } from './row-feedback';
import { RowList } from './row-list';
import { RowOptions } from './row-options';
import { Sortable, SortableHandle, SortableItem } from './sortable';

@Component({
  selector: 'app-steps-editor',
  imports: [
    Button,
    Control,
    EditorIcon,
    FormField,
    PhotoPicker,
    RowFeedback,
    RowOptions,
    Sheet,
    Sortable,
    SortableHandle,
    SortableItem,
  ],
  templateUrl: './steps-editor.html',
  styleUrl: './steps-editor.css',
})
export class StepsEditor {
  private readonly editor = inject(RecipeEditor);
  protected readonly fields = this.editor.fields.steps;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly changes = inject(ChangeDetectorRef);

  protected readonly lacksText = lacksText;
  protected readonly max = MAX_STEPS;
  protected readonly list = new RowList<StepRow>(
    this.fields().value,
    (_, index) => `paso ${index + 1}`,
  );
  protected readonly isFull = computed(() => this.list.rows().length >= MAX_STEPS);

  /** Step that is choosing its photo. */
  private readonly photoKey = signal<number | null>(null);
  protected readonly choosingPhoto = signal(false);

  protected add(): void {
    const step = newStep();
    this.list.insert(this.list.rows().length, step);
    this.focus(`#step-${step.key} textarea`);
  }

  protected photoOf({ imageId }: StepRow) {
    return this.editor.images().find(({ id }) => id === imageId);
  }

  protected choosePhoto(step: StepRow): void {
    this.photoKey.set(step.key);
    this.choosingPhoto.set(true);
  }

  protected setPhoto(imageId: string): void {
    this.change(this.photoKey(), { imageId });
    this.choosingPhoto.set(false);
  }

  protected removePhoto({ key }: StepRow): void {
    this.change(key, { imageId: null });
  }

  protected addTimer({ key }: StepRow): void {
    this.change(key, { hasTimer: true });
    this.focus(`#step-${key} .timer input`);
  }

  protected removeTimer({ key }: StepRow): void {
    this.change(key, { hasTimer: false, timerMinutes: null, timerSeconds: null });
  }

  protected timerError(index: number): string {
    const { timerMinutes, timerSeconds } = this.fields[index];
    const wrong = [timerMinutes(), timerSeconds()].find(
      (field) => field.touched() && field.invalid(),
    );
    return wrong?.errors()[0]?.message ?? '';
  }

  private change(key: number | null, changes: Partial<StepRow>): void {
    this.list.rows.update((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...changes } : row)),
    );
  }

  /** Right away, inside the tap: otherwise the iPhone does not open its keyboard. */
  private focus(selector: string): void {
    this.changes.detectChanges();
    this.host.querySelector<HTMLElement>(selector)?.focus();
  }
}
