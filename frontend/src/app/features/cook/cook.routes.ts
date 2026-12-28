import { Routes } from '@angular/router';
import { ComingSoonPage } from '../../core/pages/coming-soon-page';

/** Mounted at /recetas/:id/cocinar, without the navigation. */
export default [{ path: '', title: 'Modo cocina', component: ComingSoonPage }] satisfies Routes;
