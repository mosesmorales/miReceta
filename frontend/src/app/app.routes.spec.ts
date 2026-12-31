import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { apiErrorInterceptor } from './core/api/api-interceptors';
import { User } from './core/session/session';

describe('routes', () => {
  /** Opens an address of the real site and returns the page's frame and heading. */
  async function open(url: string, account: 'guest' | 'signed in' | 'unasked' | 'admin') {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    const harness = await RouterTestingHarness.create();
    const visit = harness.navigateByUrl(url);
    const request = await vi.waitFor(() =>
      TestBed.inject(HttpTestingController).expectOne('/api/me'),
    );
    if (account === 'guest') {
      request.flush(null, { status: 401, statusText: 'Unauthorized' });
    } else {
      request.flush({
        data: {
          id: '01',
          name: 'Ana',
          theme_chosen: account !== 'unasked',
          is_admin: account === 'admin',
        } as User,
      });
    }
    await visit;

    const page = harness.fixture.nativeElement as HTMLElement;
    // Not whenStable: a page can still be waiting for its own data.
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(page.querySelector('h1')).not.toBeNull();
    });
    return {
      url: TestBed.inject(Router).url,
      heading: page.querySelector('h1')?.textContent,
      hasNavigation: page.querySelector('nav') !== null,
    };
  }

  it.each([
    ['/', 'Mi alacena', true],
    ['/recetas/nueva', 'Nueva receta', true],
    ['/recetas/01', 'Receta', true],
    ['/recetas/01/editar', 'Editar receta', true],
    ['/ajustes', 'Ajustes', true],
    ['/recetas/01/cocinar', 'Modo cocina', false],
  ])('opens %s with a session', async (url, heading, hasNavigation) => {
    expect(await open(url, 'signed in')).toMatchObject({ url, heading, hasNavigation });
  });

  it('opens the accounts only for admins', async () => {
    expect(await open('/usuarios', 'admin')).toMatchObject({ heading: 'Usuarios' });
    TestBed.resetTestingModule();
    expect(await open('/usuarios', 'signed in')).toMatchObject({ url: '/' });
  });

  it.each([
    ['/', '/entrar', 'Entrar'],
    ['/registro', '/registro', 'Crear cuenta'],
  ])('takes guests from %s to %s', async (url, destination, heading) => {
    expect(await open(url, 'guest')).toMatchObject({
      url: destination,
      heading,
      hasNavigation: false,
    });
  });

  it.each([
    ['/', '/bienvenida'],
    ['/recetas/nueva', '/bienvenida?volver=%2Frecetas%2Fnueva'],
  ])('asks for a theme before opening %s for the first time', async (url, destination) => {
    expect(await open(url, 'unasked')).toMatchObject({
      url: destination,
      heading: '¿Cómo quieres tu cocina?',
      hasNavigation: false,
    });
  });

  it('does not ask again', async () => {
    expect(await open('/bienvenida?volver=%2Fajustes', 'signed in')).toMatchObject({
      url: '/ajustes',
    });
  });
});
