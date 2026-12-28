import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, withViewTransitions } from '@angular/router';

/** Address of the page without its query. */
function pathOf(route: ActivatedRouteSnapshot): string {
  const own = route.url.map((segment) => segment.path);
  const child = route.firstChild ? pathOf(route.firstChild) : '';
  return [...own, child].filter(Boolean).join('/');
}

/**
 * Fades from one page to the next; styles/transitions.css says how. Only between pages: filters
 * and servings also change the address, and have to answer at once.
 */
export const pageTransitions = () =>
  withViewTransitions({
    skipInitialTransition: true,
    onViewTransitionCreated: ({ transition, from, to }) => {
      const window = inject(DOCUMENT).defaultView;
      if (
        pathOf(from) === pathOf(to) ||
        window?.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        transition.skipTransition();
      }
    },
  });
