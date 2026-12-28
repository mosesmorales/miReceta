import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'estilos',
    title: 'Estilos',
    loadComponent: () =>
      import('./features/styleguide/styleguide-page').then((m) => m.StyleguidePage),
  },
  {
    path: '',
    loadComponent: () => import('./features/status/status-page').then((m) => m.StatusPage),
  },
];
