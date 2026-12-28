import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiErrorInterceptor } from '../../core/api/api-interceptors';
import type { Recipe, SharedRecipe } from './recipe-content';
import { RecipePage } from './recipe-page';
import { SharedRecipePage } from './shared-recipe-page';

@Component({ template: '' })
class OtherPage {}

const photo = (id: string) => ({
  id,
  url_large: `https://photos.example/${id}-large.webp`,
  url_small: `https://photos.example/${id}-small.webp`,
  width: 1600,
  height: 1200,
  position: 0,
});

const RECIPE: Recipe = {
  id: '01',
  title: 'Conchas',
  description: 'Pan <b>dulce</b>',
  category: 'pan',
  servings: 4,
  prep_minutes: 40,
  cook_minutes: 20,
  difficulty: 'media',
  theme_id: 'moras',
  font_id: null,
  cover_image_id: 'cover',
  is_favorite: false,
  share_token: null,
  version: 3,
  ingredients: [
    { group_name: 'Para la masa', name: 'Harina', quantity: 500, unit: 'g', note: null },
    { group_name: 'Para la masa', name: 'Leche', quantity: 0.5, unit: 'taza', note: null },
    { group_name: 'Para la costra', name: 'Sal', quantity: null, unit: 'al gusto', note: null },
  ],
  steps: [
    { text: 'Mezcla.', timer_seconds: null, image_id: null },
    { text: 'Amasa.', timer_seconds: 600, image_id: 'step' },
  ],
  images: [photo('cover'), photo('step'), photo('extra')],
  tags: [],
  created_at: '2026-12-28T19:00:00Z',
  updated_at: '2026-12-28T19:00:00Z',
};

describe('recipe pages', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: 'recetas/:id', component: RecipePage },
            { path: 'r/:token', component: SharedRecipePage },
            { path: '**', component: OtherPage },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => server.verify());

  const page = () => harness.routeNativeElement!;
  const text = (selector: string) =>
    page().querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const button = (name: string) =>
    [...page().querySelectorAll<HTMLElement>('button, a')].find(
      (item) => (item.getAttribute('aria-label') ?? item.textContent?.trim()) === name,
    )!;
  const lines = () =>
    [...page().querySelectorAll('app-ingredient-line')].map((line) =>
      line.querySelector('b')?.textContent?.replace(/\s+/g, ' ').trim(),
    );
  async function click(name: string): Promise<void> {
    button(name).click();
    await harness.fixture.whenStable();
  }
  async function open(url = '/recetas/01', changes: Partial<Recipe> = {}): Promise<void> {
    await harness.navigateByUrl(url);
    server.expectOne('/api/recipes/01').flush({ data: { ...RECIPE, ...changes } });
    await harness.fixture.whenStable();
  }

  it('shows the recipe with its theme and never reads its text as HTML', async () => {
    await open();

    expect(text('h1')).toBe('Conchas');
    expect(page().dataset['theme']).toBe('moras');
    expect(page().textContent).toContain('Pan <b>dulce</b>');
    expect(document.title).toContain('Conchas');
    expect([...page().querySelectorAll('h3')].map((title) => title.textContent?.trim())).toEqual([
      'Para la masa',
      'Para la costra',
    ]);
    expect([...page().querySelectorAll('img')].map((img) => img.alt)).toEqual([
      'Foto de Conchas',
      'Foto del paso 2',
      'Foto 1 de Conchas',
    ]);
  });

  it('recalculates for other servings and keeps them in the address', async () => {
    await open();
    await click('Una porción más');
    await click('Una porción más');

    expect(text('.servings p')).toBe('Para 6 porciones');
    expect(lines()[0]).toBe('750 g');
    expect(lines()[1]).toContain('tres cuartos');
    expect(TestBed.inject(Router).url).toBe('/recetas/01?porciones=6');
    expect(button('Cocinar').getAttribute('href')).toBe('/recetas/01/cocinar?porciones=6');

    await click('Volver a 4');
    expect(lines()[0]).toBe('500 g');
    expect(TestBed.inject(Router).url).toBe('/recetas/01');
  });

  it('starts with the servings of the address, unless they make no sense', async () => {
    await open('/recetas/01?porciones=8');
    expect(lines()[0]).toBe('1,000 g');

    await harness.navigateByUrl('/recetas/01?porciones=9000');
    expect(text('.servings p')).toBe('Para 4 porciones');
  });

  it('does not offer to cook a recipe without steps', async () => {
    await open('/recetas/01', { steps: [], ingredients: [] });

    expect(button('Cocinar')).toBeUndefined();
    expect(page().textContent).toContain('Todavía no tiene pasos');
  });

  it('puts the heart back when it could not be saved', async () => {
    await open();
    await click('Favorita');
    expect(button('Favorita').getAttribute('aria-pressed')).toBe('true');

    const request = server.expectOne('/api/recipes/01/favorite');
    expect(request.request.body).toEqual({ is_favorite: true });
    request.flush(null, { status: 500, statusText: 'Error' });
    await vi.waitFor(() => expect(button('Favorita').getAttribute('aria-pressed')).toBe('false'));
    await harness.fixture.whenStable();
    expect(page().querySelector('[role=alert]')).not.toBeNull();
  });

  it('turns the public link on and off', async () => {
    await open();
    await click('Compartir');
    await click('Crear enlace');
    server.expectOne({ method: 'POST', url: '/api/recipes/01/share' }).flush({
      data: { share_token: 'abc' },
    });
    await vi.waitFor(() =>
      expect(page().querySelector<HTMLInputElement>('input[readonly]')?.value).toBe(
        `${location.origin}/r/abc`,
      ),
    );

    await click('Apagar enlace');
    server.expectOne({ method: 'DELETE', url: '/api/recipes/01/share' }).flush(null);
    await vi.waitFor(() => expect(page().querySelector('input[readonly]')).toBeNull());
  });

  it('opens the copy in the editor', async () => {
    await open();
    await click('Más opciones');
    await click('Duplicar');
    server.expectOne('/api/recipes/01/duplicate').flush({ data: { ...RECIPE, id: '02' } });

    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/recetas/02/editar'));
  });

  it('deletes only after asking', async () => {
    await open();
    await click('Más opciones');
    await click('Borrar');
    server.expectNone('/api/recipes/01');

    await click('Borrar receta');
    server.expectOne({ method: 'DELETE', url: '/api/recipes/01' }).flush(null);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/'));
  });

  it('says when the recipe does not exist, and offers to retry other failures', async () => {
    await harness.navigateByUrl('/recetas/01');
    server.expectOne('/api/recipes/01').flush(null, { status: 503, statusText: 'Error' });
    await harness.fixture.whenStable();
    // It is not stable again until this second request ends.
    button('Intentar otra vez').click();
    const retry = await vi.waitFor(() => server.expectOne('/api/recipes/01'));
    retry.flush(null, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();

    expect(text('h2')).toBe('No encontramos esta receta');
  });

  it('shows a shared recipe without anything of its owner', async () => {
    const shared: SharedRecipe = {
      ...RECIPE,
      theme_id: 'matcha',
      font_id: 'cuaderno',
      cover_image: null,
      steps: [{ text: 'Mezcla.', timer_seconds: null, image: null }],
      images: [],
    };
    await harness.navigateByUrl('/r/abc?porciones=2');
    server.expectOne('/api/shared/abc').flush({ data: shared });
    await harness.fixture.whenStable();

    expect(text('h1')).toBe('Conchas');
    expect(page().dataset['theme']).toBe('matcha');
    expect(lines()[0]).toBe('250 g');
    for (const action of ['Favorita', 'Editar', 'Compartir', 'Más opciones', 'Cocinar']) {
      expect(button(action)).toBeUndefined();
    }
  });

  it('explains a link that was turned off', async () => {
    await harness.navigateByUrl('/r/abc');
    server.expectOne('/api/shared/abc').flush(null, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();

    expect(text('h2')).toBe('Este enlace ya no abre');
  });
});
