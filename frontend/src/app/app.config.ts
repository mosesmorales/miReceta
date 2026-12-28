import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { routes } from './app.routes';
import { apiErrorInterceptor, csrfInterceptor } from './core/api/api-interceptors';
import { PageTitle } from './core/navigation/page-title';
import { pageTransitions } from './core/navigation/page-transitions';
import { sessionInterceptor } from './core/session/session-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The first one wraps the rest: the session sees the ApiError that the second one creates.
    provideHttpClient(withInterceptors([sessionInterceptor, apiErrorInterceptor, csrfInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      pageTransitions(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    { provide: TitleStrategy, useExisting: PageTitle },
  ],
};
