import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../api/api-error';
import { RETURN_PARAM } from '../navigation/return-url';
import { Session } from './session';

/** Sends the person to sign in when the server ends a session that was open. */
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof ApiError && error.status === 401 && session.isSignedIn()) {
        session.end();
        void router.navigate(['/entrar'], { queryParams: { [RETURN_PARAM]: router.url } });
      }
      return throwError(() => error);
    }),
  );
};
