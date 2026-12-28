import { CanDeactivateFn, Routes } from '@angular/router';
import { CookPage } from './cook-page';

const askWhileTimersRun: CanDeactivateFn<CookPage> = (page) => page.canLeave();

/** Mounted at /recetas/:id/cocinar, without the navigation. */
export default [
  {
    path: '',
    title: 'Modo cocina',
    component: CookPage,
    canDeactivate: [askWhileTimersRun],
  },
] satisfies Routes;
