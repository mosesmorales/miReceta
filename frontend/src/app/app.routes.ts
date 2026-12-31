import { Routes } from '@angular/router';
import { PlainLayout } from './core/layout/plain-layout';
import { Shell } from './core/layout/shell';
import { ConnectionErrorPage } from './core/pages/connection-error-page';
import { NotFoundPage } from './core/pages/not-found-page';
import {
  adminGuard,
  guestGuard,
  signedInGuard,
  themeChosenGuard,
  themePendingGuard,
} from './core/session/session-guards';

/**
 * Every address of the site. Each feature defines its pages in its own *.routes.ts.
 * PlainLayout and Shell already put the page inside `<main>`.
 */
export const routes: Routes = [
  {
    path: 'estilos',
    title: 'Estilos',
    loadComponent: () =>
      import('./features/styleguide/styleguide-page').then((m) => m.StyleguidePage),
  },
  {
    path: 'estado',
    title: 'Estado',
    loadComponent: () => import('./features/status/status-page').then((m) => m.StatusPage),
  },
  // Shell goes before PlainLayout: with an empty address the first one without a path wins.
  {
    path: '',
    component: Shell,
    canActivate: [signedInGuard, themeChosenGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadChildren: () => import('./features/pantry/pantry.routes'),
      },
      { path: 'ajustes', loadChildren: () => import('./features/account/settings.routes') },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadChildren: () => import('./features/admin/admin.routes'),
      },
      // The editor goes first: otherwise "nueva" would be read as the id of a recipe.
      { path: 'recetas', loadChildren: () => import('./features/editor/editor.routes') },
      { path: 'recetas/:id', loadChildren: () => import('./features/recipe/recipe.routes') },
    ],
  },
  {
    path: '',
    component: PlainLayout,
    children: [
      { path: 'r/:token', loadChildren: () => import('./features/recipe/shared-recipe.routes') },
      {
        path: 'entrar',
        canActivate: [guestGuard],
        loadChildren: () => import('./features/account/sign-in.routes'),
      },
      {
        path: 'registro',
        canActivate: [guestGuard],
        loadChildren: () => import('./features/account/sign-up.routes'),
      },
      {
        path: 'bienvenida',
        canActivate: [signedInGuard, themePendingGuard],
        loadChildren: () => import('./features/account/welcome.routes'),
      },
      {
        path: 'recetas/:id/cocinar',
        canActivate: [signedInGuard],
        loadChildren: () => import('./features/cook/cook.routes'),
      },
    ],
  },
  { path: 'sin-conexion', title: 'Sin conexión', component: ConnectionErrorPage },
  { path: '**', title: 'No encontrada', component: NotFoundPage },
];
