import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiErrorInterceptor } from '../../core/api/api-interceptors';
import { Session, User } from '../../core/session/session';
import editorRoutes from './editor.routes';
import type { Recipe } from './recipe-form';

@Component({ template: 'Alacena' })
class PantryStub {}

const recipe = (changes: Partial<Recipe> = {}) =>
  ({
    ...{ id: 'r1', title: 'Conchas', description: '', category: null, difficulty: null },
    ...{ servings: 4, prep_minutes: null, cook_minutes: null, theme_id: null, font_id: null },
    ...{ cover_image_id: null, version: 3, ingredients: [], steps: [], images: [], tags: [] },
    ...changes,
  }) as unknown as Recipe;

describe('EditorPage', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: '', pathMatch: 'full', component: PantryStub },
            { path: 'recetas', children: editorRoutes },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(TestBed.inject(Session), 'isSignedIn').mockReturnValue(true);
    vi.spyOn(TestBed.inject(Session), 'user').mockReturnValue({ theme_id: 'matcha' } as User);
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const title = () => page().querySelector<HTMLInputElement>('input[placeholder^="Conchas"]')!;
  const status = () => page().querySelector('[data-testid=save-status]')?.textContent?.trim();
  const button = (text: string) =>
    [...page().querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!;
  const write = (text: string) => {
    title().value = text;
    title().dispatchEvent(new Event('input'));
  };
  const request = (method: string, url: string) =>
    vi.waitFor(() => server.expectOne({ method, url }), { timeout: 3000 });
  const shows = (text: string) => vi.waitFor(() => expect(page().textContent).toContain(text));

  const openRecipe = async (current = recipe()) => {
    await harness.navigateByUrl('/recetas/r1/editar');
    (await request('GET', '/api/recipes/r1')).flush({ data: current });
    await vi.waitFor(() => expect(title().value).toBe(current.title));
  };

  it('creates the draft with the first change and gives it its address on the same page', async () => {
    await harness.navigateByUrl('/recetas/nueva');
    const input = title();
    server.expectNone('/api/recipes');

    write('Pay');
    (await request('POST', '/api/recipes')).flush({ data: recipe({ title: '', version: 1 }) });
    const save = await request('PUT', '/api/recipes/r1');
    expect(save.request.body).toMatchObject({ version: 1, title: 'Pay', ingredients: [] });
    save.flush({ data: recipe({ title: 'Pay', version: 2 }) });

    await vi.waitFor(() => expect(router.url).toBe('/recetas/r1/editar'));
    await vi.waitFor(() => expect(status()).toBe('Guardado'));
    expect(title()).toBe(input);
    server.expectNone('/api/recipes/r1');
  });

  it('never reads the text of a recipe as HTML', async () => {
    const text = '<img src="x" onerror="alert(1)">';
    await openRecipe(
      recipe({
        title: text,
        description: text,
        ingredients: [{ group_name: text, name: text, quantity: 1, unit: null, note: text }],
        steps: [{ text, timer_seconds: null, image_id: null }],
        tags: [{ name: text, slug: 'img' }],
      }),
    );

    await shows(text);
    expect(page().querySelector('img[src="x"], [onerror]')).toBeNull();
  });

  it('stops saving when someone else saved first, until the person chooses', async () => {
    await openRecipe();
    write('La mía');
    (await request('PUT', '/api/recipes/r1')).flush({}, { status: 409, statusText: 'Conflict' });
    (await request('GET', '/api/recipes/r1')).flush({
      data: recipe({ title: 'La otra', version: 4 }),
    });
    await shows('Esta receta cambió en otro lugar');
    server.expectNone('/api/recipes/r1');

    button('Quedarme con esta').click();
    const save = await request('PUT', '/api/recipes/r1');
    expect(save.request.body).toMatchObject({ version: 4, title: 'La mía' });
    save.flush({ data: recipe({ title: 'La mía', version: 5 }) });
    await vi.waitFor(() => expect(status()).toBe('Guardado'));
  });

  it('can take the version of the other place', async () => {
    await openRecipe();
    write('La mía');
    (await request('PUT', '/api/recipes/r1')).flush({}, { status: 409, statusText: 'Conflict' });
    (await request('GET', '/api/recipes/r1')).flush({
      data: recipe({ title: 'La otra', version: 4 }),
    });
    await shows('Esta receta cambió en otro lugar');

    button('Usar la otra versión').click();
    await vi.waitFor(() => expect(title().value).toBe('La otra'));
    await vi.waitFor(() => expect(status()).toBe('Guardado'));
  });

  it('is not a conflict when the newer version is what was just sent', async () => {
    await openRecipe();
    write('Conchas ricas');
    (await request('PUT', '/api/recipes/r1')).error(new ProgressEvent('error'));
    await shows('Tus últimos cambios no se han guardado');

    button('Guardar ahora').click();
    (await request('PUT', '/api/recipes/r1')).flush({}, { status: 409, statusText: 'Conflict' });
    (await request('GET', '/api/recipes/r1')).flush({
      data: recipe({ title: 'Conchas ricas', version: 4 }),
    });

    await vi.waitFor(() => expect(status()).toBe('Guardado'));
    expect(page().textContent).not.toContain('Esta receta cambió en otro lugar');
  });

  it('forgets a photo that was deleted in another place and saves the rest', async () => {
    await openRecipe(recipe({ cover_image_id: 'i1' }));
    write('Sin foto');
    (await request('PUT', '/api/recipes/r1')).flush(
      { errors: { cover_image_id: ['La foto no es de esta receta.'] } },
      { status: 422, statusText: 'Invalid' },
    );
    (await request('GET', '/api/recipes/r1')).flush({ data: recipe() });
    const save = await request('PUT', '/api/recipes/r1');
    expect(save.request.body).toMatchObject({ title: 'Sin foto', cover_image_id: null });
    save.flush({ data: recipe({ version: 4 }) });
  });

  it('saves before leaving', async () => {
    await openRecipe();
    write('Al salir');
    const leaving = router.navigateByUrl('/');
    (await request('PUT', '/api/recipes/r1')).flush({ data: recipe({ version: 4 }) });
    expect(await leaving).toBe(true);
  });

  it('asks before leaving what could not be saved', async () => {
    await openRecipe();
    write('Sin internet');
    const first = router.navigateByUrl('/');
    (await request('PUT', '/api/recipes/r1')).error(new ProgressEvent('error'));
    await vi.waitFor(() => expect(page().querySelector('dialog[open]')).toBeTruthy());
    button('Quedarme').click();
    expect(await first).toBe(false);

    const second = router.navigateByUrl('/');
    (await request('PUT', '/api/recipes/r1')).error(new ProgressEvent('error'));
    await vi.waitFor(() => expect(page().querySelector('dialog[open]')).toBeTruthy());
    button('Salir sin guardar').click();
    expect(await second).toBe(true);
  });
});
