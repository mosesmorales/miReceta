import { Routes } from '@angular/router';
import { RecipePage } from './recipe-page';

/** Mounted at /recetas/:id. The page changes the title to the one of the recipe. */
export default [{ path: '', title: 'Receta', component: RecipePage }] satisfies Routes;
