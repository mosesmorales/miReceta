import { Routes } from '@angular/router';
import { WelcomePage } from './welcome-page';

/** Mounted at /bienvenida, only until the person answers. */
export default [{ path: '', title: 'Elige tu tema', component: WelcomePage }] satisfies Routes;
