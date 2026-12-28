import { Component, computed, inject } from '@angular/core';
import { apiResource } from '../../core/api/api-client';
import { Control, Field } from '../../shared/ui/field';
import { EditorIcon } from './icon';
import { RecipeEditor } from './recipe-editor';
import { MAX_TAGS, MAX_TAG_LENGTH, tagKey } from './recipe-form';

/** Tags as chips. A tag is added with Enter, with a comma or when leaving the field. */
@Component({
  selector: 'app-tags-editor',
  imports: [Control, EditorIcon, Field],
  template: `
    <app-field label="Etiquetas" optional [hint]="hint()">
      <input
        appControl
        type="text"
        list="known-tags"
        autocomplete="off"
        enterkeyhint="done"
        placeholder="Sin horno, de la abuela…"
        [disabled]="isFull()"
        #input
        (input)="write(input)"
        (keydown.enter)="$event.preventDefault(); add(input)"
        (blur)="add(input)"
      />
    </app-field>
    <datalist id="known-tags">
      @for (tag of suggestions(); track tag) {
        <option [value]="tag"></option>
      }
    </datalist>
    @if (tags().length) {
      <ul class="mt-3 flex flex-wrap gap-2" aria-label="Etiquetas de la receta">
        @for (tag of tags(); track tag) {
          <li
            class="flex max-w-full items-center rounded-full border-2 border-border bg-surface pl-4"
          >
            <span class="min-w-0 wrap-anywhere">{{ tag }}</span>
            <button
              type="button"
              class="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full"
              [attr.aria-label]="'Quitar la etiqueta ' + tag"
              (click)="remove(tag)"
            >
              <app-editor-icon name="close" class="size-4!" />
            </button>
          </li>
        }
      </ul>
    }
  `,
})
export class TagsEditor {
  protected readonly tags = inject(RecipeEditor).fields.tags().value;
  protected readonly isFull = computed(() => this.tags().length >= MAX_TAGS);
  protected readonly hint = computed(() =>
    this.isFull()
      ? `Llegaste al tope de ${MAX_TAGS} etiquetas.`
      : 'Sepáralas con una coma o con Enter.',
  );

  /** Only a help to write. If it fails, the field still works. */
  private readonly known = apiResource('/tags', () => ({}));
  protected readonly suggestions = computed(() =>
    this.known.hasValue()
      ? this.known
          .value()
          .data.map(({ name }) => name)
          .filter((name) => !this.has(name))
      : [],
  );

  protected write(input: HTMLInputElement): void {
    if (input.value.includes(',')) {
      this.add(input);
    }
  }

  protected add(input: HTMLInputElement): void {
    for (const part of input.value.split(',')) {
      const tag = part.trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH);
      if (tag && !this.has(tag) && !this.isFull()) {
        this.tags.update((tags) => [...tags, tag]);
      }
    }
    input.value = '';
  }

  protected remove(tag: string): void {
    this.tags.update((tags) => tags.filter((other) => other !== tag));
  }

  private has(tag: string): boolean {
    return this.tags().some((other) => tagKey(other) === tagKey(tag));
  }
}
