import { ActivatedRouteSnapshot, withViewTransitions } from '@angular/router';

/** Address of the page without its query. */
function pathOf(route: ActivatedRouteSnapshot): string {
  const own = route.url.map((segment) => segment.path);
  const child = route.firstChild ? pathOf(route.firstChild) : '';
  return [...own, child].filter(Boolean).join('/');
}

/**
 * Fades from one page to the next; styles/transitions.css says how. Filters and servings also
 * change the address, but stay on the same page and have to answer at once.
 */
export const pageTransitions = () =>
  withViewTransitions({
    skipInitialTransition: true,
    onViewTransitionCreated: ({ transition, from, to }) => {
      if (pathOf(from) === pathOf(to)) {
        // Skipping it here would report an error in the console, so the styles leave it empty.
        transition.types?.add('same-page');
      }
    },
  });
