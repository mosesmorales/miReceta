import { Routes } from '@angular/router';
import { ComingSoonPage } from '../../core/pages/coming-soon-page';

/** Mounted at /recetas. */
export default [
  { path: 'nueva', title: 'Nueva receta', component: ComingSoonPage },
  { path: ':id/editar', title: 'Editar receta', component: ComingSoonPage },
] satisfies Routes;
