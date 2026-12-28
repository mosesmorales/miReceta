import { Routes } from '@angular/router';
import { ComingSoonPage } from '../../core/pages/coming-soon-page';

/** Mounted at /registro, only without a session. */
export default [{ path: '', title: 'Crear cuenta', component: ComingSoonPage }] satisfies Routes;
