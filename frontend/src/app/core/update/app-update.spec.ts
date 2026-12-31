import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppUpdate, OPEN_PAGE } from './app-update';

@Component({ template: '' })
class TestPage {}

const page = (hash: string) => `<script src="main-${hash}.js" type="module"></script>`;

describe('AppUpdate', () => {
  const openPage = vi.fn();
  let script: HTMLScriptElement;

  beforeEach(() => {
    openPage.mockClear();
    script = document.createElement('script');
    script.type = 'text/plain';
    script.setAttribute('src', 'main-OLD.js');
    document.head.append(script);
    TestBed.configureTestingModule({
      providers: [
        { provide: OPEN_PAGE, useValue: openPage },
        provideRouter([
          { path: '', pathMatch: 'full', component: TestPage },
          { path: 'recetas/nueva', component: TestPage },
          { path: 'ajustes', loadComponent: () => Promise.reject(new Error('gone')) },
        ]),
      ],
    });
    TestBed.inject(AppUpdate);
  });

  afterEach(() => {
    script.remove();
    vi.unstubAllGlobals();
  });

  async function comeBack(answer: () => Promise<Response>): Promise<void> {
    const fetched = vi.fn(answer);
    vi.stubGlobal('fetch', fetched);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(fetched).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve));
  }

  it('loads the new version when the person comes back to the pantry', async () => {
    await TestBed.inject(Router).navigateByUrl('/?q=mole');
    await comeBack(async () => new Response(page('NEW')));
    expect(openPage).toHaveBeenCalledExactlyOnceWith('/?q=mole');
  });

  it('waits for the pantry while a recipe is being written', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/recetas/nueva');
    await comeBack(async () => new Response(page('NEW')));
    expect(openPage).not.toHaveBeenCalled();

    await router.navigateByUrl('/');
    expect(openPage).toHaveBeenCalledExactlyOnceWith('/');
  });

  it.each([
    ['the version is the same', async () => new Response(page('OLD'))],
    ['the server fails', async () => new Response(page('NEW'), { status: 500 })],
    ['another page answers', async () => new Response('<h1>Wifi</h1>')],
    ['there is no connection', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('stays as it is when %s', async (_case, answer) => {
    await TestBed.inject(Router).navigateByUrl('/');
    await comeBack(answer);
    expect(openPage).not.toHaveBeenCalled();
  });

  it('opens a page that only the new version has', async () => {
    vi.stubGlobal('fetch', async () => new Response(page('NEW')));
    await TestBed.inject(Router)
      .navigateByUrl('/ajustes')
      .catch(() => undefined);
    await vi.waitFor(() => expect(openPage).toHaveBeenCalledExactlyOnceWith('/ajustes'));
  });
});
