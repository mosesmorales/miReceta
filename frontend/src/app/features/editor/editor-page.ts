import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Session } from '../../core/session/session';
import { FontPicker } from '../../shared/fonts/font-picker';
import type { FontId } from '../../shared/fonts/fonts';
import { CATEGORIES, DIFFICULTIES } from '../../shared/recipe/labels';
import { LoadingPot } from '../../shared/scene/loading-pot';
import { WallCard } from '../../shared/scene/wall-card';
import { WindowLight } from '../../shared/scene/window-light';
import { Button, ButtonLink } from '../../shared/ui/button';
import { EmptyState } from '../../shared/ui/empty-state';
import { Control, Field } from '../../shared/ui/field';
import { Notice } from '../../shared/ui/notice';
import { Sheet } from '../../shared/ui/sheet';
import { ThemePicker } from '../../shared/ui/theme-picker';
import type { ThemeId } from '../../shared/ui/themes';
import { IngredientsEditor } from './ingredients-editor';
import { optionsOf } from './labels';
import { PhotoUploads } from './photo-uploads';
import { PhotosEditor } from './photos-editor';
import { RecipeEditor } from './recipe-editor';
import { StepsEditor } from './steps-editor';
import { TagsEditor } from './tags-editor';

type NumberField = 'servings' | 'prepMinutes' | 'cookMinutes';

/** Creates and edits a recipe, at /recetas/nueva and /recetas/:id/editar. */
@Component({
  selector: 'app-editor-page',
  imports: [
    Button,
    ButtonLink,
    Control,
    EmptyState,
    Field,
    FontPicker,
    FormField,
    IngredientsEditor,
    LoadingPot,
    Notice,
    PhotosEditor,
    RouterLink,
    Sheet,
    StepsEditor,
    TagsEditor,
    ThemePicker,
    WallCard,
    WindowLight,
  ],
  providers: [RecipeEditor, PhotoUploads],
  templateUrl: './editor-page.html',
  styleUrl: './editor-page.css',
  host: {
    // The recipe is written wearing its own theme and font.
    class: 'relative block min-h-dvh text-text',
    '[attr.data-theme]': 'themeId()',
    '[attr.data-font]': 'fontId()',
    '(window:online)': 'editor.flush()',
    '(document:visibilitychange)': 'editor.flush()',
    '(window:beforeunload)': 'warnBeforeClosing($event)',
  },
})
export class EditorPage {
  /** From the address. A new recipe has none. */
  readonly id = input<string>();

  protected readonly editor = inject(RecipeEditor);
  private readonly uploads = inject(PhotoUploads);
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly categories = optionsOf(CATEGORIES);
  protected readonly difficulties = optionsOf(DIFFICULTIES);

  protected readonly isNew = computed(() => this.editor.recipeId() === null);
  protected readonly heading = computed(() =>
    this.id() || !this.isNew() ? 'Editar receta' : 'Nueva receta',
  );
  protected readonly themeId = computed(() => this.editor.model().themeId);
  protected readonly fontId = computed(() => this.editor.model().fontId);
  private readonly pending = computed(() => this.editor.dirty() || this.uploads.uploading());

  protected readonly status = computed(() => {
    if (this.editor.saving()) {
      return 'Guardando…';
    }
    if (this.editor.dirty()) {
      return this.editor.invalid() ? 'Corrige lo marcado para guardar' : 'Sin guardar';
    }
    return this.isNew() ? 'Se guarda sola mientras escribes' : 'Guardado';
  });

  protected readonly saveProblem = computed(() => {
    const error = this.editor.saveError();
    if (!error) {
      return '';
    }
    return error.status === 404
      ? 'Esta receta ya no existe. Quizá la borraste en otro lugar.'
      : (Object.values(error.fieldErrors)[0] ?? error.message);
  });

  /** The person is on the way out, and answers here if they stay. */
  protected readonly askingToLeave = signal(false);
  private answer?: (leave: boolean) => void;
  private leaving = false;

  constructor() {
    effect(() => {
      const id = this.id() ?? null;
      untracked(() => {
        if (id === null || id !== this.editor.recipeId()) {
          this.uploads.clear();
          void this.editor.open(id);
        }
      });
    });
    effect(() => {
      if (this.editor.recipeId()) {
        untracked(() => this.showAddress());
      }
    });
    effect(() => {
      if (!this.askingToLeave()) {
        this.answerLeaving(false);
      }
    });
  }

  /** Saves what is pending and asks only if it could not be saved. */
  async canLeave(nextUrl: string): Promise<boolean> {
    if (nextUrl === this.ownAddress()) {
      return true;
    }

    this.leaving = true;
    if (this.editor.loadState() === 'ready') {
      await this.editor.flush();
    }
    // Without a session nothing can be saved anymore.
    const leave = !this.pending() || !this.session.isSignedIn() || (await this.askToLeave());
    this.leaving = false;
    if (!leave) {
      this.showAddress();
    }
    return leave;
  }

  protected answerLeaving(leave: boolean): void {
    this.answer?.(leave);
    this.answer = undefined;
    this.askingToLeave.set(false);
  }

  protected warnBeforeClosing(event: Event): void {
    if (this.pending()) {
      event.preventDefault();
      void this.editor.flush();
    }
  }

  protected reload(): void {
    void this.editor.open(this.id() ?? null);
  }

  protected numberError(name: NumberField): string {
    const field = this.editor.fields[name]();
    return field.touched() ? (field.errors()[0]?.message ?? '') : '';
  }

  protected useAccountTheme(use: boolean): void {
    this.setTheme(use ? null : (this.session.user()?.theme_id ?? 'aesthetic'));
  }

  protected useAccountFont(use: boolean): void {
    this.setFont(use ? null : (this.session.user()?.font_id ?? 'elegante'));
  }

  protected setTheme(themeId: ThemeId | null): void {
    this.editor.model.update((model) => ({ ...model, themeId }));
  }

  protected setFont(fontId: FontId | null): void {
    this.editor.model.update((model) => ({ ...model, fontId }));
  }

  private askToLeave(): Promise<boolean> {
    this.askingToLeave.set(true);
    return new Promise((resolve) => (this.answer = resolve));
  }

  private ownAddress(): string | null {
    const id = this.editor.recipeId();
    return id && `/recetas/${id}/editar`;
  }

  /** Gives a new recipe its address, so that reloading the page opens it. */
  private showAddress(): void {
    const address = this.ownAddress();
    if (address && this.id() === undefined && !this.leaving) {
      void this.router.navigateByUrl(address, { replaceUrl: true });
    }
  }
}
