import { Routes } from '@angular/router';
import { ComingSoonPage } from '../../core/pages/coming-soon-page';

/** Mounted at /r/:token. Public: it opens without a session. */
export default [
  { path: '', title: 'Receta compartida', component: ComingSoonPage },
] satisfies Routes;
