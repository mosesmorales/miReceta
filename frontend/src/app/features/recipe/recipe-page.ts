import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { ApiClient, apiResource } from '../../core/api/api-client';
import { ApiError } from '../../core/api/api-error';
import { APP_NAME } from '../../core/app-name';
import { OpeningRecipe } from '../../shared/recipe/recipe-preview';
import { LoadingPot } from '../../shared/scene/loading-pot';
import { WallCard } from '../../shared/scene/wall-card';
import { Button, ButtonLink } from '../../shared/ui/button';
import { EmptyState } from '../../shared/ui/empty-state';
import { Notice } from '../../shared/ui/notice';
import { Sheet } from '../../shared/ui/sheet';
import { errorText } from './error-text';
import { Recipe, previewContent, toContent } from './recipe-content';
import { RecipeIcon } from './recipe-icon';
import { RecipeView } from './recipe-view';
import { ShareSheet } from './share-sheet';

/** A recipe of the account, at /recetas/:id. */
@Component({
  selector: 'app-recipe-page',
  imports: [
    Button,
    ButtonLink,
    EmptyState,
    LoadingPot,
    Notice,
    RecipeIcon,
    RecipeView,
    RouterLink,
    ShareSheet,
    Sheet,
    WallCard,
  ],
  templateUrl: './recipe-page.html',
  styleUrl: './recipe-frame.css',
  host: {
    // Without its own theme or font, the recipe wears the ones of the account.
    class: 'recipe-page block min-h-dvh text-text',
    '[attr.data-theme]': 'look()?.theme_id',
    '[attr.data-font]': 'look()?.font_id',
  },
})
export class RecipePage {
  /** From the address. */
  readonly id = input.required<string>();

  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);
  private readonly window = inject(DOCUMENT).defaultView!;

  protected readonly resource = apiResource('/recipes/{recipe}', () => ({
    path: { recipe: this.id() },
  }));
  protected readonly recipe = computed(() =>
    this.resource.hasValue() ? this.resource.value().data : undefined,
  );
  /** From the pantry, while the recipe arrives. */
  private readonly opening = inject(OpeningRecipe);
  private readonly preview = computed(() => {
    const preview = this.opening.preview();
    return preview?.id === this.id() ? preview : undefined;
  });
  protected readonly look = computed(() => this.recipe() ?? this.preview());
  protected readonly content = computed(() => {
    const recipe = this.recipe();
    if (recipe) {
      return toContent(recipe);
    }
    const preview = this.preview();
    return preview && !this.loadError() ? previewContent(preview) : undefined;
  });
  protected readonly loadError = computed(() => this.resource.error() as ApiError | undefined);
  protected readonly name = computed(() => this.recipe()?.title || 'Receta sin título');

  protected readonly sharing = signal(false);
  protected readonly showingMore = signal(false);
  protected readonly confirmingDelete = signal(false);
  protected readonly duplicating = signal(false);
  protected readonly deleting = signal(false);
  protected readonly actionError = signal('');

  constructor() {
    const title = inject(Title);
    effect(() => {
      if (this.recipe()) {
        title.setTitle(`${this.name()} · ${APP_NAME}`);
      }
    });
  }

  /** The heart changes at once, and goes back if it could not be saved. */
  protected async toggleFavorite({ id, is_favorite }: Recipe): Promise<void> {
    this.actionError.set('');
    this.patch({ is_favorite: !is_favorite });
    try {
      await this.api.put('/recipes/{recipe}/favorite', {
        path: { recipe: id },
        body: { is_favorite: !is_favorite },
      });
    } catch (error) {
      this.patch({ is_favorite });
      this.actionError.set(errorText(error));
    }
  }

  protected patch(changes: Partial<Recipe>): void {
    this.resource.update((current) => current && { data: { ...current.data, ...changes } });
  }

  protected print(): void {
    this.showingMore.set(false);
    // An open sheet would be printed on top of the recipe.
    setTimeout(() => this.window.print());
  }

  /** The copy has the same title, so it opens in the editor to give it another. */
  protected async duplicate(): Promise<void> {
    this.duplicating.set(true);
    this.actionError.set('');
    try {
      const { data } = await this.api.post('/recipes/{recipe}/duplicate', {
        path: { recipe: this.id() },
      });
      await this.router.navigate(['/recetas', data.id, 'editar']);
    } catch (error) {
      this.actionError.set(errorText(error));
      this.showingMore.set(false);
    } finally {
      this.duplicating.set(false);
    }
  }

  protected askToDelete(): void {
    this.showingMore.set(false);
    this.confirmingDelete.set(true);
  }

  protected async delete(): Promise<void> {
    this.deleting.set(true);
    this.actionError.set('');
    try {
      await this.api.delete('/recipes/{recipe}', { path: { recipe: this.id() } });
      await this.router.navigateByUrl('/', { replaceUrl: true });
    } catch (error) {
      this.actionError.set(errorText(error));
      this.confirmingDelete.set(false);
    } finally {
      this.deleting.set(false);
    }
  }
}
