import { Routes } from '@angular/router';
import { SharedRecipePage } from './shared-recipe-page';

/** Mounted at /r/:token. Public: it opens without a session. */
export default [
  { path: '', title: 'Receta compartida', component: SharedRecipePage },
] satisfies Routes;
