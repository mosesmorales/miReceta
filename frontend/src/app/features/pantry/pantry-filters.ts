import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Category, isCategory } from './categories';

export interface Filters {
  search: string;
  category: Category | null;
  tag: string | null;
  favorite: boolean;
}

const NO_FILTERS: Filters = { search: '', category: null, tag: null, favorite: false };

/** Longest search the API accepts. */
export const SEARCH_MAX_LENGTH = 100;

function readFilters(params: ParamMap): Filters {
  const category = params.get('categoria');
  return {
    search: (params.get('buscar') ?? '').trim().slice(0, SEARCH_MAX_LENGTH),
    category: isCategory(category) ? category : null,
    tag: params.get('etiqueta') || null,
    favorite: params.get('favoritas') === '1',
  };
}

const isSame = (a: Filters, b: Filters) =>
  a.search === b.search &&
  a.category === b.category &&
  a.tag === b.tag &&
  a.favorite === b.favorite;

/**
 * The filters live in the address, so they survive a reload and are still there when someone
 * comes back from a recipe. The page provides it, to read its own route.
 */
@Injectable()
export class PantryFilters {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly current = computed(() => readFilters(this.params()), { equal: isSame });
  readonly isActive = computed(() => !isSame(this.current(), NO_FILTERS));

  /** `replace` changes the address without adding a step to the browser history. */
  change(changes: Partial<Filters>, { replace = false } = {}): void {
    const next = { ...this.current(), ...changes };
    if (isSame(next, this.current())) {
      return;
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        buscar: next.search || null,
        categoria: next.category,
        etiqueta: next.tag,
        favoritas: next.favorite ? 1 : null,
      },
      replaceUrl: replace,
    });
  }

  clear(): void {
    this.change(NO_FILTERS);
  }
}
