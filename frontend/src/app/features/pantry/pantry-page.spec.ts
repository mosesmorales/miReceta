import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiErrorInterceptor } from '../../core/api/api-interceptors';
import { PantryPage } from './pantry-page';
import type { RecipeSummary } from './pantry-recipes';

@Component({ template: '' })
class OtherPage {}

const recipe = (id: string, changes: Partial<RecipeSummary> = {}): RecipeSummary => ({
  id,
  title: `Receta ${id}`,
  category: null,
  servings: 4,
  prep_minutes: null,
  cook_minutes: null,
  difficulty: null,
  theme_id: null,
  font_id: null,
  cover_image: null,
  is_favorite: false,
  tags: [],
  updated_at: '2026-12-28T19:00:00Z',
  ...changes,
});

describe('PantryPage', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: '', component: PantryPage },
            { path: '**', component: OtherPage },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    vi.useRealTimers();
    server.verify();
  });

  const page = () => harness.routeNativeElement!;
  const settle = async () => {
    await harness.fixture.whenStable();
    harness.detectChanges();
  };
  const button = (text: string) =>
    [...page().querySelectorAll('button')].find((item) => item.textContent.includes(text))!;
  const heart = (name: string) =>
    page().querySelector<HTMLButtonElement>(`[aria-label="Favorita: ${name}"]`)!;
  const names = () =>
    [...page().querySelectorAll('app-jar .title')].map((title) => title.textContent);
  const searchBox = () => page().querySelector<HTMLInputElement>('input[type=search]')!;
  const type = (text: string) => {
    searchBox().value = text;
    searchBox().dispatchEvent(new Event('input'));
  };

  /** Waits for the call to the list and checks its filters. */
  async function listRequest(params: Record<string, string> = {}): Promise<TestRequest> {
    const request = await vi.waitFor(() => {
      harness.detectChanges();
      return server.expectOne(({ url }) => url === '/api/recipes');
    });
    const sent = request.request.params;
    expect(Object.fromEntries(sent.keys().map((key) => [key, sent.get(key)]))).toEqual(params);
    return request;
  }

  async function answer(request: TestRequest, data: RecipeSummary[], next: string | null = null) {
    request.flush({ data, links: {}, meta: { next_cursor: next } });
    await settle();
  }

  async function open(url: string, params: Record<string, string>, data: RecipeSummary[]) {
    await harness.navigateByUrl(url);
    server
      .expectOne('/api/tags')
      .flush({ data: [{ name: 'Pan dulce', slug: 'pan-dulce' }], links: {}, meta: {} });
    await answer(await listRequest(params), data);
  }

  it('never reads the text of a recipe as HTML', async () => {
    const text = '<img src="x" onerror="alert(1)">';
    await open('/', {}, [recipe('1', { title: text, tags: [{ name: text, slug: 'img' }] })]);

    expect(names()).toEqual([text]);
    expect(page().querySelector('img[src="x"], [onerror]')).toBeNull();
  });

  it('shows each recipe with its own theme and font, and sends untitled drafts to the editor', async () => {
    await open('/', {}, [
      recipe('1', { title: 'Conchas', theme_id: 'conchita', font_id: 'pasteleria' }),
      recipe('2', { title: '' }),
    ]);

    const [first, draft] = page().querySelectorAll('app-jar');
    expect(first.getAttribute('data-font')).toBe('pasteleria');
    expect(first.querySelector('.jar')?.getAttribute('data-theme')).toBe('conchita');
    expect(first.querySelector('a')?.getAttribute('href')).toBe('/recetas/1');
    expect(draft.textContent).toContain('Receta sin título');
    expect(draft.querySelector('a')?.getAttribute('href')).toBe('/recetas/2/editar');
    expect(page().querySelector('[role=status]')?.textContent).toBe('2 recetas');
  });

  it('invites to create the first recipe when the pantry is empty', async () => {
    await open('/', {}, []);

    expect(page().textContent).toContain('Tu alacena está esperando su primera receta');
    expect(page().querySelector('app-empty-state a')?.getAttribute('href')).toBe('/recetas/nueva');
  });

  it('takes the filters from the address and ignores a category that does not exist', async () => {
    await open(
      '/?buscar=concha&categoria=pan&etiqueta=pan-dulce&favoritas=1',
      { search: 'concha', category: 'pan', tag: 'pan-dulce', favorite: '1' },
      [],
    );

    expect(searchBox().value).toBe('concha');
    expect(button('Pan').getAttribute('aria-pressed')).toBe('true');
    expect(button('Favoritas').getAttribute('aria-pressed')).toBe('true');
    expect(page().querySelector('select')?.value).toBe('pan-dulce');

    button('Ver todas las recetas').click();
    await answer(await listRequest(), [recipe('1')]);
    expect(TestBed.inject(Router).url).toBe('/');
    expect(searchBox().value).toBe('');

    await harness.navigateByUrl('/?categoria=inventada');
    await settle();
    expect(names()).toEqual(['Receta 1']);
  });

  it('searches once typing stops, and a filter takes the pending text along', async () => {
    await open('/', {}, [recipe('1')]);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    type('con');
    vi.advanceTimersByTime(200);
    type('concha ');
    vi.advanceTimersByTime(200);
    server.expectNone(({ url }) => url === '/api/recipes');
    vi.advanceTimersByTime(100);
    vi.useRealTimers();

    const search = await listRequest({ search: 'concha' });
    expect(names()).toEqual(['Receta 1']);
    expect(searchBox().value).toBe('concha ');
    await answer(search, [recipe('2')]);
    expect(names()).toEqual(['Receta 2']);

    type('pay');
    button('Postre').click();
    await answer(await listRequest({ search: 'pay', category: 'postre' }), []);
  });

  it('does not come back to the pantry when the search was still waiting', async () => {
    await open('/', {}, []);
    type('concha');
    await harness.navigateByUrl('/recetas/1');
    await new Promise((resolve) => setTimeout(resolve, 350));

    expect(TestBed.inject(Router).url).toBe('/recetas/1');
  });

  it('adds the next page without repeating recipes', async () => {
    await harness.navigateByUrl('/');
    server.expectOne('/api/tags').flush({ data: [] });
    await answer(await listRequest(), [recipe('1'), recipe('2')], 'abc');

    button('Ver más recetas').click();
    (await listRequest({ cursor: 'abc' })).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(page().querySelector('[role=alert]')).not.toBeNull();

    button('Ver más recetas').click();
    await answer(await listRequest({ cursor: 'abc' }), [recipe('2'), recipe('3')]);
    expect(names()).toEqual(['Receta 1', 'Receta 2', 'Receta 3']);
    expect(page().querySelector('[role=alert]')).toBeNull();
    expect(button('Ver más recetas')).toBeUndefined();
    await vi.waitFor(() => expect(document.activeElement?.getAttribute('href')).toBe('/recetas/3'));
  });

  it('drops a page that arrives after the filters changed', async () => {
    await harness.navigateByUrl('/');
    server.expectOne('/api/tags').flush({ data: [] });
    await answer(await listRequest(), [recipe('1')], 'abc');

    button('Ver más recetas').click();
    const late = await listRequest({ cursor: 'abc' });
    button('Pan').click();
    await answer(await listRequest({ category: 'pan' }), [recipe('5')], 'xyz');
    await answer(late, [recipe('2')]);

    expect(names()).toEqual(['Receta 5']);
  });

  it('marks the heart at once, sends quick taps in order and keeps the last one', async () => {
    await open('/', {}, [recipe('1')]);
    const url = '/api/recipes/1/favorite';

    heart('Receta 1').click();
    await settle();
    expect(heart('Receta 1').getAttribute('aria-pressed')).toBe('true');
    heart('Receta 1').click();
    await settle();

    const first = server.expectOne(url);
    expect(first.request.body).toEqual({ is_favorite: true });
    first.flush({ data: recipe('1', { is_favorite: true }) });
    const second = await vi.waitFor(() => server.expectOne(url));
    expect(second.request.body).toEqual({ is_favorite: false });
    second.flush({ data: recipe('1') });
    await settle();

    expect(heart('Receta 1').getAttribute('aria-pressed')).toBe('false');
  });

  it('puts the heart back and explains why when it cannot be saved', async () => {
    await open('/', {}, [recipe('1', { is_favorite: true })]);

    heart('Receta 1').click();
    server
      .expectOne('/api/recipes/1/favorite')
      .flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(heart('Receta 1').getAttribute('aria-pressed')).toBe('true');
    expect(page().querySelector('[role=alert]')?.textContent).toContain('“Receta 1”');
  });

  it('offers to retry when the recipes cannot be loaded', async () => {
    await harness.navigateByUrl('/');
    server.expectOne('/api/tags').flush(null, { status: 500, statusText: 'Error' });
    (await listRequest()).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(page().querySelector('select')).toBeNull();

    button('Intentar otra vez').click();
    await answer(await listRequest(), [recipe('1')]);
    expect(names()).toEqual(['Receta 1']);
  });
});
