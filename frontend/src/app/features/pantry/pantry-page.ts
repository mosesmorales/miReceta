import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiResource } from '../../core/api/api-client';
import { ApiError } from '../../core/api/api-error';
import { Session } from '../../core/session/session';
import { CategoryIcon } from '../../shared/recipe/category-icon';
import { formatMinutes } from '../../shared/recipe/duration';
import { OpeningRecipe } from '../../shared/recipe/recipe-preview';
import { WindowLight } from '../../shared/scene/window-light';
import { Button, ButtonLink } from '../../shared/ui/button';
import { EmptyState } from '../../shared/ui/empty-state';
import { Control } from '../../shared/ui/field';
import { Jar } from '../../shared/ui/jar';
import { Notice } from '../../shared/ui/notice';
import { Shelf } from '../../shared/ui/shelf';
import { CATEGORIES } from './categories';
import { greet } from './greeting';
import { Filters, PantryFilters, SEARCH_MAX_LENGTH } from './pantry-filters';
import { PantryRecipes, RecipeSummary } from './pantry-recipes';
import { pickForToday } from './today';

const SEARCH_DELAY = 300;

/** The recipes of the account as jars on shelves, with search, filters and favorites. */
@Component({
  selector: 'app-pantry-page',
  imports: [
    Button,
    ButtonLink,
    CategoryIcon,
    Control,
    EmptyState,
    Jar,
    Notice,
    RouterLink,
    Shelf,
    WindowLight,
  ],
  providers: [PantryFilters, PantryRecipes],
  templateUrl: './pantry-page.html',
  styleUrl: './pantry-page.css',
})
export class PantryPage {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly pantryFilters = inject(PantryFilters);
  protected readonly pantry = inject(PantryRecipes);

  private readonly opening = inject(OpeningRecipe);

  protected readonly greeting = greet(inject(Session).user()?.name);
  protected readonly categories = CATEGORIES;
  protected readonly searchMaxLength = SEARCH_MAX_LENGTH;
  protected readonly placeholders = [1, 2, 3, 4];

  protected readonly filters = this.pantryFilters.current;
  protected readonly isFiltered = this.pantryFilters.isActive;
  private searchTimer?: ReturnType<typeof setTimeout>;
  /** What the search box says. It follows the address, except while someone is typing. */
  protected readonly searchText = linkedSignal<string, string>({
    source: () => this.filters().search,
    computation: (search, previous) =>
      previous && (this.searchTimer !== undefined || previous.value.trim() === search)
        ? previous.value
        : search,
  });

  private readonly tagList = apiResource('/tags', () => ({}));
  /** Without its list, the tag of the address still shows so that it can be removed. */
  protected readonly tags = computed(() => {
    const tags = this.tagList.hasValue() ? this.tagList.value().data : [];
    const { tag } = this.filters();
    return tag && !tags.some(({ slug }) => slug === tag)
      ? [...tags, { slug: tag, name: tag }]
      : tags;
  });

  protected readonly summary = computed(() => {
    const count = this.pantry.recipes()?.length;
    if (this.pantry.error()) {
      return '';
    }
    if (count === undefined || this.pantry.isLoading()) {
      return 'Buscando en la alacena…';
    }
    if (count === 0) {
      return '';
    }
    if (this.pantry.hasMore()) {
      return `Las primeras ${count} recetas`;
    }
    return count === 1 ? '1 receta' : `${count} recetas`;
  });

  /** Stays in place while the filters change what is on the shelves. */
  protected readonly today = linkedSignal<RecipeSummary[] | undefined, RecipeSummary | null>({
    source: () => (this.isFiltered() ? undefined : this.pantry.recipes()),
    computation: (recipes, previous) =>
      previous?.value ?? (recipes ? pickForToday(recipes, new Date()) : null),
  });

  protected readonly favoriteError = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));
    afterNextRender(() => this.revealCategory());
  }

  /** On a phone, the category that comes in the address can start outside of the row. */
  private revealCategory(): void {
    const row = this.element.querySelector<HTMLElement>('.categories');
    const chosen = row?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (row && chosen) {
      row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
    }
  }

  protected typeSearch(text: string): void {
    this.searchText.set(text);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.applySearch(), SEARCH_DELAY);
  }

  protected applySearch(): void {
    this.change({}, { replace: true });
  }

  /** Whatever is in the search box goes along, even if its delay has not passed. */
  protected change(changes: Partial<Filters>, options?: { replace: boolean }): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = undefined;
    this.pantryFilters.change({ search: this.searchText().trim(), ...changes }, options);
  }

  protected clearFilters(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = undefined;
    this.searchText.set('');
    this.pantryFilters.clear();
    this.element.querySelector<HTMLElement>('input[type=search]')?.focus({ preventScroll: true });
  }

  /** A draft without a title has nothing to read yet, so it opens in the editor. */
  protected linkTo(recipe: RecipeSummary): string[] {
    return recipe.title ? ['/recetas', recipe.id] : ['/recetas', recipe.id, 'editar'];
  }

  protected totalTime({ prep_minutes, cook_minutes }: RecipeSummary): string {
    const minutes = (prep_minutes ?? 0) + (cook_minutes ?? 0);
    return minutes ? formatMinutes(minutes) : '';
  }

  /** Lets the photo that was chosen grow into the cover of the recipe. */
  protected open(recipe: RecipeSummary, event: Event): void {
    if (!(event.target as Element).closest('a')) {
      return;
    }
    this.opening.open(recipe);
    (event.currentTarget as Element)
      .querySelector('img')
      ?.style.setProperty('view-transition-name', 'recipe-cover');
  }

  protected async toggleFavorite(recipe: RecipeSummary): Promise<void> {
    this.favoriteError.set('');
    try {
      await this.pantry.toggleFavorite(recipe);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error;
      }
      this.favoriteError.set(
        `No pudimos guardar el cambio en “${recipe.title || 'Receta sin título'}”. ${error.message}`,
      );
    }
  }

  /** The button can disappear with the last page, so the focus moves on to the first new jar. */
  protected async loadMore(): Promise<void> {
    const firstNew = await this.pantry.loadMore();
    if (firstNew) {
      afterNextRender(
        () =>
          this.element
            .querySelector<HTMLElement>(`[data-recipe="${firstNew}"] a`)
            ?.focus({ preventScroll: true }),
        { injector: this.injector },
      );
    }
  }
}
