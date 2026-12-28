import { Routes } from '@angular/router';
import { SignInPage } from './sign-in-page';

/** Mounted at /entrar, only without a session. */
export default [{ path: '', title: 'Entrar', component: SignInPage }] satisfies Routes;
