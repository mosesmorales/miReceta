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

/** Only for admins; everyone else goes to their pantry. The API checks it again. */
export const adminGuard: CanActivateFn = async () => {
  const session = inject(Session);
  const router = inject(Router);
  await session.load();

  return session.user()?.is_admin === true || router.parseUrl('/');
};

/** Only a clear "no" counts: an account without the field was never prepared to be asked. */
const mustChooseTheme = (session: Session) => session.user()?.theme_chosen === false;

/** Asks once for a theme before the first page. Without a session, `signedInGuard` decides. */
export const themeChosenGuard: CanActivateFn = async (_route, state) => {
  const session = inject(Session);
  const router = inject(Router);
  await session.load();

  return (
    !mustChooseTheme(session) ||
    router.createUrlTree(['/bienvenida'], {
      queryParams: state.url === '/' ? {} : { [RETURN_PARAM]: state.url },
    })
  );
};

/** Skips the question for people who already answered it. */
export const themePendingGuard: CanActivateFn = async (route) => {
  const session = inject(Session);
  const router = inject(Router);
  await session.load();

  return (
    !session.isSignedIn() ||
    mustChooseTheme(session) ||
    router.parseUrl(safeReturnUrl(route.queryParams[RETURN_PARAM]))
  );
};
