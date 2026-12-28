import { Routes } from '@angular/router';
import { ComingSoonPage } from '../../core/pages/coming-soon-page';

/** Mounted at /entrar, only without a session. */
export default [{ path: '', title: 'Entrar', component: ComingSoonPage }] satisfies Routes;
