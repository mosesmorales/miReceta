import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { ApiClient, apiResource } from '../../core/api/api-client';
import { ApiError } from '../../core/api/api-error';
import type { Operation, SuccessBody } from '../../core/api/api-types';
import { PantryFilters } from './pantry-filters';

type RecipePage = SuccessBody<Operation<'/recipes', 'get'>>;
export type RecipeSummary = RecipePage['data'][number];

interface RecipeList {
  recipes: RecipeSummary[];
  nextCursor: string | null;
}

/** The recipes that match the filters, page by page. */
@Injectable()
export class PantryRecipes {
  private readonly api = inject(ApiClient);
  private readonly filters = inject(PantryFilters);

  private readonly query = computed(() => {
    const { search, category, tag, favorite } = this.filters.current();
    return { search, category, tag, favorite: favorite || null };
  });
  private readonly firstPage = apiResource('/recipes', () => ({ query: this.query() }));

  /** Keeps the previous recipes in view while the ones for new filters arrive. */
  private readonly list = linkedSignal<RecipePage | undefined, RecipeList | undefined>({
    source: () => (this.firstPage.hasValue() ? this.firstPage.value() : undefined),
    computation: (page, previous) =>
      page ? { recipes: page.data, nextCursor: page.meta.next_cursor } : previous?.value,
  });
  /** Hearts already shown to the person but not yet confirmed by the API. */
  private readonly unsavedFavorites = signal<ReadonlyMap<string, boolean>>(new Map());

  /** Undefined until the first answer. */
  readonly recipes = computed(() => {
    const unsaved = this.unsavedFavorites();
    return this.list()?.recipes.map((recipe) => ({
      ...recipe,
      is_favorite: unsaved.get(recipe.id) ?? recipe.is_favorite,
    }));
  });
  readonly hasMore = computed(() => !!this.list()?.nextCursor);
  readonly isLoading = this.firstPage.isLoading;
  readonly error = computed(() => toApiError(this.firstPage.error()));

  private readonly loadingMore = signal(false);
  /** Belongs to the filters it failed with. */
  private readonly failedMore = linkedSignal<object, ApiError | null>({
    source: this.query,
    computation: () => null,
  });
  readonly isLoadingMore = this.loadingMore.asReadonly();
  readonly moreError = this.failedMore.asReadonly();

  retry(): void {
    this.firstPage.reload();
  }

  /** Adds the next page and returns the id of its first recipe, if there was one. */
  async loadMore(): Promise<string | null> {
    const cursor = this.list()?.nextCursor;
    if (!cursor || this.loadingMore()) {
      return null;
    }

    const query = this.query();
    this.loadingMore.set(true);
    this.failedMore.set(null);
    try {
      const page = await this.api.get('/recipes', { query: { ...query, cursor } });
      const list = this.list();
      // With other filters, or after a reload, this page no longer follows what is on screen.
      if (query !== this.query() || list?.nextCursor !== cursor) {
        return null;
      }
      const known = new Set(list.recipes.map((recipe) => recipe.id));
      const added = page.data.filter((recipe) => !known.has(recipe.id));
      this.list.set({
        recipes: [...list.recipes, ...added],
        nextCursor: page.meta.next_cursor,
      });
      return added[0]?.id ?? null;
    } catch (error) {
      const failure = toApiError(error);
      if (query === this.query()) {
        this.failedMore.set(failure);
      }
      return null;
    } finally {
      this.loadingMore.set(false);
    }
  }

  /**
   * Changes the heart at once and saves it afterwards. If it fails the heart goes back and this
   * rejects with an ApiError. Unmarked recipes stay in view, even among the favorites, so that a
   * slip can be undone.
   */
  async toggleFavorite({ id, is_favorite }: RecipeSummary): Promise<void> {
    const isSaving = this.unsavedFavorites().has(id);
    this.setUnsaved(id, !is_favorite);
    // The call in progress sends the last value when it finishes, so they never arrive in disorder.
    if (isSaving) {
      return;
    }

    try {
      let saved: boolean;
      do {
        saved = this.unsavedFavorites().get(id)!;
        await this.api.put('/recipes/{recipe}/favorite', {
          path: { recipe: id },
          body: { is_favorite: saved },
        });
        this.saveInList(id, saved);
      } while (this.unsavedFavorites().get(id) !== saved);
    } finally {
      this.setUnsaved(id, null);
    }
  }

  private setUnsaved(id: string, value: boolean | null): void {
    this.unsavedFavorites.update((current) => {
      const next = new Map(current);
      if (value === null) {
        next.delete(id);
      } else {
        next.set(id, value);
      }
      return next;
    });
  }

  private saveInList(id: string, is_favorite: boolean): void {
    this.list.update(
      (list) =>
        list && {
          ...list,
          recipes: list.recipes.map((recipe) =>
            recipe.id === id ? { ...recipe, is_favorite } : recipe,
          ),
        },
    );
  }
}

/** Anything that is not an ApiError is a bug, and is reported instead of shown. */
function toApiError(error: unknown): ApiError | null {
  if (!error) {
    return null;
  }
  // Resources wrap what is not an Error; interceptors already turned the rest into ApiError.
  const cause = error instanceof ApiError ? error : (error as Error).cause;
  if (cause instanceof ApiError) {
    return cause;
  }
  throw error;
}
