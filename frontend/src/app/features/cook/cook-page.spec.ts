import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiErrorInterceptor } from '../../core/api/api-interceptors';
import cookRoutes from './cook.routes';

@Component({ template: 'Receta' })
class RecipeStub {}

const RECIPE = {
  ...{ id: 'r1', title: 'Conchas', servings: 4, theme_id: 'moras', font_id: null, version: 1 },
  ingredients: [
    { group_name: 'Masa', name: 'Harina', quantity: 2, unit: 'taza', note: null },
    { group_name: 'Masa', name: 'Sal', quantity: null, unit: 'pizca', note: null },
    { group_name: 'Costra', name: 'Azúcar', quantity: 100, unit: 'g', note: null },
  ],
  steps: [
    { text: 'Mezcla <b>todo</b>.', timer_seconds: null, image_id: null },
    { text: 'Hornea.', timer_seconds: 600, image_id: 'i1' },
  ],
  images: [{ id: 'i1', url_large: '/large.webp', width: 1600, height: 1200 }],
};

describe('CookPage', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();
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
            { path: 'recetas/:id/cocinar', children: cookRoutes },
            { path: 'recetas/:id', component: RecipeStub },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const shows = (text: string) => vi.waitFor(() => expect(page().textContent).toContain(text));
  const press = (text: string) =>
    [...page().querySelectorAll<HTMLElement>('button, a')]
      .find((element) => element.textContent?.trim() === text)!
      .click();
  const open = async (query = '', recipe: object = RECIPE) => {
    await harness.navigateByUrl(`/recetas/r1/cocinar${query}`);
    (await vi.waitFor(() => server.expectOne('/api/recipes/r1'))).flush({ data: recipe });
    await shows('Conchas');
  };

  it('goes through the steps one at a time and keeps the servings on the way out', async () => {
    await open('?porciones=6');
    expect(page().dataset['theme']).toBe('moras');
    expect(page().textContent).toContain('Paso 1 de 2');
    expect(page().textContent).toContain('Mezcla <b>todo</b>.');
    expect(page().textContent).not.toContain('Hornea.');

    press('Siguiente');
    await shows('Paso 2 de 2');
    expect(router.url).toBe('/recetas/r1/cocinar?porciones=6&paso=2');
    expect(page().querySelector('img')?.getAttribute('src')).toBe('/large.webp');

    press('Terminar');
    await shows('¡Listo, a disfrutar!');
    press('Volver a la receta');
    await vi.waitFor(() => expect(router.url).toBe('/recetas/r1?porciones=6'));
  });

  it('shows the ingredients in groups, for the servings of the address', async () => {
    await open('?porciones=6');
    const sheet = page().querySelector('app-sheet')!;
    expect([...sheet.querySelectorAll('h3')].map((h) => h.textContent)).toEqual(['Masa', 'Costra']);
    expect(sheet.textContent).toContain('Para 6 porciones');
    expect(sheet.textContent).toMatch(/3\s+tazas/);
    expect(sheet.textContent).toMatch(/150\s+g/);
  });

  it.each([
    ['?paso=99', '¡Listo, a disfrutar!'],
    ['?paso=-3', 'Paso 1 de 2'],
    ['?paso=hola', 'Paso 1 de 2'],
  ])('survives a wrong step in the address: %s', async (query, text) => {
    await open(query);
    expect(page().textContent).toContain(text);
  });

  it('keeps the timer of another step in sight and asks before losing it', async () => {
    await open('?paso=2');
    press('Contar 10\u00A0min');
    await shows('10:00');
    press('Pausar');
    await shows('Seguir');
    press('Anterior');
    await shows('en pausa');

    void router.navigateByUrl('/recetas/r1');
    await vi.waitFor(() => expect(page().querySelector('dialog[open]')).toBeTruthy());
    press('Seguir cocinando');
    await vi.waitFor(() => expect(page().querySelector('dialog[open]')).toBeNull());
    expect(router.url).toBe('/recetas/r1/cocinar?paso=1');

    void router.navigateByUrl('/recetas/r1');
    await vi.waitFor(() => expect(page().querySelector('dialog[open]')).toBeTruthy());
    press('Salir y quitarlos');
    await vi.waitFor(() => expect(router.url).toBe('/recetas/r1'));
  });

  it('warns that the screen can turn off, and the warning can be closed', async () => {
    await open();
    await shows('Tu pantalla puede apagarse sola');
    page().querySelector<HTMLElement>('[aria-label="Cerrar aviso"]')!.click();
    await vi.waitFor(() => expect(page().querySelector('.screen-notice')).toBeNull());
  });

  it('says what happens with no steps, or when the recipe does not exist', async () => {
    await open('', { ...RECIPE, steps: [] });
    expect(page().textContent).toContain('Esta receta aún no tiene pasos');

    await harness.navigateByUrl('/recetas/r2/cocinar');
    (await vi.waitFor(() => server.expectOne('/api/recipes/r2'))).flush(
      {},
      { status: 404, statusText: 'Not Found' },
    );
    await shows('No encontramos esta receta');
  });
});
