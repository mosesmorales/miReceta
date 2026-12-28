import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { RETURN_PARAM, safeReturnUrl } from '../navigation/return-url';
import { Session } from './session';

/** Shows the connection error in place of the page, without changing the address. */
function connectionError(router: Router, target: string): RedirectCommand {
  return new RedirectCommand(router.parseUrl('/sin-conexion'), {
    skipLocationChange: true,
    state: { target },
  });
}

/** Lets in only people with a session; the rest sign in and come back to where they were going. */
export const signedInGuard: CanActivateFn = async (_route, state) => {
  const session = inject(Session);
  const router = inject(Router);
  await session.load();

  if (session.error()) {
    return connectionError(router, state.url);
  }
  return (
    session.isSignedIn() ||
    router.createUrlTree(['/entrar'], {
      queryParams: state.url === '/' ? {} : { [RETURN_PARAM]: state.url },
    })
  );
};

/** Keeps people who already have a session out of the sign-in pages. */
export const guestGuard: CanActivateFn = async (route, state) => {
  const session = inject(Session);
  const router = inject(Router);
  await session.load();

  if (session.error()) {
    return connectionError(router, state.url);
  }
  return !session.isSignedIn() || router.parseUrl(safeReturnUrl(route.queryParams[RETURN_PARAM]));
};
