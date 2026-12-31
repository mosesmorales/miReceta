import { Routes } from '@angular/router';
import { UsersPage } from './users-page';

/** Mounted at /usuarios. */
export default [{ path: '', title: 'Usuarios', component: UsersPage }] satisfies Routes;
