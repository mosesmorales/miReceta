import { Routes } from '@angular/router';
import { SignUpPage } from './sign-up-page';

/** Mounted at /registro, only without a session. */
export default [{ path: '', title: 'Crear cuenta', component: SignUpPage }] satisfies Routes;
