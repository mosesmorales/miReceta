import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  HttpXsrfTokenExtractor,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, defer, last, switchMap, throwError } from 'rxjs';
import { ApiError } from './api-error';
import { API_PREFIX } from './api-request';

const CSRF_URL = `${API_PREFIX}/sanctum/csrf-cookie`;
const CSRF_HEADER = 'X-XSRF-TOKEN';
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export const isApiRequest = (request: HttpRequest<unknown>) =>
  request.url.startsWith(`${API_PREFIX}/`);

/** Turns every failure of the API into an ApiError. */
export const apiErrorInterceptor: HttpInterceptorFn = (request, next) =>
  isApiRequest(request)
    ? next(request).pipe(
        catchError((error: unknown) =>
          throwError(() => (error instanceof HttpErrorResponse ? ApiError.from(error) : error)),
        ),
      )
    : next(request);

/**
 * Asks for the CSRF cookie before the first write, and once more if Laravel says it expired.
 * It sets the header itself because Angular reads the cookie before this interceptor runs.
 */
export const csrfInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request) || SAFE_METHODS.includes(request.method)) {
    return next(request);
  }

  const tokens = inject(HttpXsrfTokenExtractor);
  const send = () =>
    defer(() => {
      const token = tokens.getToken();
      return next(token ? request.clone({ setHeaders: { [CSRF_HEADER]: token } }) : request);
    });
  const refreshAndSend = () =>
    next(new HttpRequest('GET', CSRF_URL)).pipe(last(), switchMap(send));

  if (!tokens.getToken()) {
    return refreshAndSend();
  }

  return send().pipe(
    catchError((error: unknown) =>
      error instanceof HttpErrorResponse && error.status === 419
        ? refreshAndSend()
        : throwError(() => error),
    ),
  );
};
