import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ApiClient } from '../api/api-client';
import { apiErrorInterceptor } from '../api/api-interceptors';
import { ConnectionErrorPage } from '../pages/connection-error-page';
import { Session, User } from './session';
import { guestGuard, signedInGuard } from './session-guards';
import { sessionInterceptor } from './session-interceptor';

@Component({ template: '{{ url }}' })
class TestPage {
  protected readonly url = inject(Router).url;
}

const USER = { id: '01', name: 'Ana', email: 'ana@example.com' } as User;

describe('Session', () => {
  let server: HttpTestingController;
  let router: Router;
  let session: Session;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionInterceptor, apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'entrar', component: TestPage, canActivate: [guestGuard] },
          { path: 'sin-conexion', component: ConnectionErrorPage },
          { path: 'recetas/:id', component: TestPage, canActivate: [signedInGuard] },
          { path: '', component: TestPage, canActivate: [signedInGuard] },
        ]),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    session = TestBed.inject(Session);
  });

  afterEach(() => server.verify());

  /** The guard asks for the account a moment after the navigation starts. */
  const accountRequest = () => vi.waitFor(() => server.expectOne('/api/me'));
  const rejectAccount = async (status: number) =>
    (await accountRequest()).flush({ message: 'x' }, { status, statusText: 'Error' });

  it('lets in someone with a session and asks for the account only once', async () => {
    const harness = await RouterTestingHarness.create();
    const visit = harness.navigateByUrl('/recetas/1');
    (await accountRequest()).flush({ data: USER });
    await visit;
    await harness.navigateByUrl('/');

    expect(session.user()).toEqual(USER);
    expect(router.url).toBe('/');
  });

  it('sends guests to sign in and remembers where they were going', async () => {
    const visit = router.navigateByUrl('/recetas/1?paso=2');
    await rejectAccount(401);
    await visit;

    expect(session.error()).toBeNull();
    expect(router.parseUrl(router.url).queryParams).toEqual({ volver: '/recetas/1?paso=2' });
    expect(router.url).toMatch(/^\/entrar/);
  });

  it('takes signed-in people from /entrar to where they were going', async () => {
    const visit = router.navigateByUrl('/entrar?volver=%2Frecetas%2F1');
    (await accountRequest()).flush({ data: USER });
    await visit;

    expect(router.url).toBe('/recetas/1');
  });

  it('offers to retry when the account cannot be checked, and then opens the page', async () => {
    const harness = await RouterTestingHarness.create();
    const visit = harness.navigateByUrl('/recetas/1');
    await rejectAccount(503);
    await visit;

    const button = harness.routeNativeElement?.querySelector('button');
    expect(button?.textContent).toContain('Intentar otra vez');

    button?.click();
    await rejectAccount(503);
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(harness.routeNativeElement?.querySelector('button')?.disabled).toBe(false);
    });

    harness.routeNativeElement?.querySelector('button')?.click();
    (await accountRequest()).flush({ data: USER });
    await vi.waitFor(() => expect(router.url).toBe('/recetas/1'));
  });

  it('asks to sign in again when the server ends an open session', async () => {
    const signIn = session.signIn({ email: 'ana@example.com', password: 'secreta123' });
    server.expectOne('/api/auth/login').flush({ data: USER });
    await signIn;
    await router.navigateByUrl('/recetas/1');

    const call = TestBed.inject(ApiClient).get('/me');
    await rejectAccount(401);
    await expect(call).rejects.toMatchObject({ status: 401 });

    await vi.waitFor(() => expect(router.url).toBe('/entrar?volver=%2Frecetas%2F1'));
    expect(session.isSignedIn()).toBe(false);
  });

  it('forgets the account after signing out', async () => {
    const signIn = session.signIn({ email: 'ana@example.com', password: 'secreta123' });
    server.expectOne('/api/auth/login').flush({ data: USER });
    await signIn;

    const signOut = session.signOut();
    server.expectOne('/api/auth/logout').flush(null, { status: 204, statusText: 'No Content' });
    await signOut;
    await session.load();

    expect(session.user()).toBeNull();
  });
});
