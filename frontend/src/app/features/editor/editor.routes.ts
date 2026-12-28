import { CanDeactivateFn, Routes, UrlMatcher } from '@angular/router';
import { EditorPage } from './editor-page';

/**
 * One route for both addresses. With two, Angular would build the page again when a new recipe gets
 * its own address, in the middle of the first word.
 */
const editorAddress: UrlMatcher = (segments) => {
  const [first, second] = segments;
  if (segments.length === 1 && first.path === 'nueva') {
    return { consumed: segments };
  }
  return segments.length === 2 && second.path === 'editar'
    ? { consumed: segments, posParams: { id: first } }
    : null;
};

const saveBeforeLeaving: CanDeactivateFn<EditorPage> = (page, _route, _state, next) =>
  page.canLeave(next.url);

/** Mounted at /recetas. */
export default [
  {
    matcher: editorAddress,
    title: ({ paramMap }) => (paramMap.has('id') ? 'Editar receta' : 'Nueva receta'),
    component: EditorPage,
    canDeactivate: [saveBeforeLeaving],
  },
] satisfies Routes;
