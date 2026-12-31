import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiErrorInterceptor } from '../../core/api/api-interceptors';
import { THEMES } from '../../shared/ui/themes';
import { Session, User } from '../../core/session/session';
import settingsRoutes from './settings.routes';
import signInRoutes from './sign-in.routes';
import signUpRoutes from './sign-up.routes';
import welcomeRoutes from './welcome.routes';

@Component({ template: '' })
class OtherPage {}

const USER: User = {
  id: '01',
  name: 'Lupita',
  email: 'lupita@example.com',
  theme_id: 'fresita',
  font_id: 'redondita',
  theme_chosen: true,
  is_admin: false,
};

let server: HttpTestingController;
let router: Router;
let harness: RouterTestingHarness;

const page = () => harness.routeNativeElement as HTMLElement;
const input = (selector: string) => page().querySelector<HTMLInputElement>(selector)!;
const text = () => page().textContent;

async function type(selector: string, value: string): Promise<void> {
  input(selector).value = value;
  input(selector).dispatchEvent(new Event('input', { bubbles: true }));
  await harness.fixture.whenStable();
}

async function submit(): Promise<void> {
  page().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
  await harness.fixture.whenStable();
}

beforeEach(async () => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([apiErrorInterceptor])),
      provideHttpClientTesting(),
      provideRouter([
        { path: 'entrar', children: signInRoutes },
        { path: 'registro', children: signUpRoutes },
        { path: 'bienvenida', children: welcomeRoutes },
        { path: 'ajustes', children: settingsRoutes },
        { path: '**', component: OtherPage },
      ]),
    ],
  });
  server = TestBed.inject(HttpTestingController);
  router = TestBed.inject(Router);
  harness = await RouterTestingHarness.create();
});

afterEach(() => server.verify());

describe('SignInPage', () => {
  it('explains what is missing without calling the API, and goes to the first error', async () => {
    await harness.navigateByUrl('/entrar');
    document.body.append(harness.fixture.nativeElement);
    expect(text()).not.toContain('Escribe tu correo.');

    await submit();

    expect(text()).toContain('Escribe tu correo.');
    expect(text()).toContain('Escribe tu contraseña.');
    expect(document.activeElement).toBe(input('[type=email]'));
  });

  it('lets the person fix only the password after a rejected attempt, and returns them', async () => {
    await harness.navigateByUrl('/entrar?volver=%2Frecetas%2F1');
    await type('[type=email]', 'lupita@example.com');
    await type('[type=password]', 'equivocada');
    await submit();
    server
      .expectOne('/api/auth/login')
      .flush(
        { message: 'x', errors: { email: ['El correo o la contraseña no coinciden.'] } },
        { status: 422, statusText: 'Unprocessable' },
      );
    await vi.waitFor(() => expect(text()).toContain('El correo o la contraseña no coinciden.'));

    await type('[type=password]', 'secreta123');
    expect(text()).not.toContain('no coinciden');
    await submit();
    const request = server.expectOne('/api/auth/login');
    expect(request.request.body).toEqual({ email: 'lupita@example.com', password: 'secreta123' });
    request.flush({ data: USER });

    await vi.waitFor(() => expect(router.url).toBe('/recetas/1'));
  });

  it('shows errors that belong to no field, and allows retrying without changes', async () => {
    await harness.navigateByUrl('/entrar');
    await type('[type=email]', 'lupita@example.com');
    await type('[type=password]', 'secreta123');
    await submit();
    server
      .expectOne('/api/auth/login')
      .flush({ message: 'x' }, { status: 429, statusText: 'Too Many Requests' });
    await vi.waitFor(() =>
      expect(page().querySelector('[role=alert]')?.textContent).toContain('muchos intentos'),
    );

    await submit();
    server.expectOne('/api/auth/login').flush({ data: USER });
    await vi.waitFor(() => expect(router.url).toBe('/'));
  });
});

describe('SignUpPage', () => {
  it('creates the account and opens the pantry', async () => {
    await harness.navigateByUrl('/registro');
    await type('[autocomplete=name]', 'Lupita');
    await type('[type=email]', 'lupita@example.com');
    await type('[type=password]', 'secreta123');
    await submit();
    const request = server.expectOne('/api/auth/register');
    expect(request.request.body).toEqual({
      name: 'Lupita',
      email: 'lupita@example.com',
      password: 'secreta123',
    });
    request.flush({ data: USER }, { status: 201, statusText: 'Created' });

    await vi.waitFor(() => expect(router.url).toBe('/'));
  });

  it('counts the password limit in bytes, as the server does', async () => {
    await harness.navigateByUrl('/registro');
    await type('[type=password]', 'ñ'.repeat(37));
    await submit();
    expect(text()).toContain('Es demasiado larga.');

    await type('[type=password]', 'n'.repeat(72));
    expect(text()).not.toContain('Es demasiado larga.');
  });
});

describe('SettingsPage', () => {
  const checked = () =>
    Array.from(page().querySelectorAll<HTMLInputElement>('[type=radio]:checked')).map(
      ({ value }) => value,
    );
  const choose = async (value: string) => {
    input(`[value=${value}]`).click();
    await harness.fixture.whenStable();
  };
  const update = () => server.expectOne({ method: 'PATCH', url: '/api/me' });

  async function open(user: User): Promise<void> {
    const signIn = TestBed.inject(Session).signIn({ email: user.email, password: 'secreta123' });
    server.expectOne('/api/auth/login').flush({ data: user });
    await signIn;
    await harness.navigateByUrl('/ajustes');
  }

  it('changes the initial font together with the theme', async () => {
    await open(USER);
    expect(checked()).toEqual(['fresita', 'redondita']);

    await choose('matcha');
    const request = update();
    expect(request.request.body).toEqual({ theme_id: 'matcha', font_id: 'cuaderno' });
    request.flush({ data: { ...USER, theme_id: 'matcha', font_id: 'cuaderno' } });

    await vi.waitFor(() => expect(text()).toContain('Guardado'));
    expect(checked()).toEqual(['matcha', 'cuaderno']);
  });

  it('keeps a font the person picked when the theme changes', async () => {
    await open({ ...USER, font_id: 'clarita' });
    await choose('moras');
    const request = update();
    expect(request.request.body).toEqual({ theme_id: 'moras' });
    request.flush({ data: { ...USER, theme_id: 'moras', font_id: 'clarita' } });
    await harness.fixture.whenStable();
  });

  it('sends one change at a time and ends with the last choice', async () => {
    await open({ ...USER, font_id: 'clarita' });
    await choose('conchita');
    const first = update();
    await choose('matcha');
    await choose('moras');
    first.flush({ data: { ...USER, theme_id: 'conchita', font_id: 'clarita' } });

    const last = await vi.waitFor(update);
    expect(last.request.body).toEqual({ theme_id: 'moras' });
    last.flush({ data: { ...USER, theme_id: 'moras', font_id: 'clarita' } });
    await vi.waitFor(() => expect(text()).toContain('Guardado'));
    expect(checked()).toEqual(['moras', 'clarita']);
  });

  it('goes back to the saved style when it cannot be saved', async () => {
    await open(USER);
    await choose('moras');
    update().flush(null, { status: 503, statusText: 'Unavailable' });

    await vi.waitFor(() => expect(text()).toContain('Tu estilo sigue como estaba.'));
    expect(checked()).toEqual(['fresita', 'redondita']);
  });

  it('saves the name', async () => {
    await open(USER);
    await type('[autocomplete=name]', '  Lupe ');
    await submit();
    const request = update();
    expect(request.request.body).toEqual({ name: 'Lupe' });
    request.flush({ data: { ...USER, name: 'Lupe' } });
    await vi.waitFor(() => expect(text()).toContain('Guardamos tu nombre.'));
  });

  it('changes the password and empties the form', async () => {
    await open(USER);
    const fill = async () => {
      await type('input[autocomplete=current-password]', 'secreta123');
      await type('input[autocomplete=new-password]', 'otra-secreta');
      input('input[autocomplete=new-password]')
        .closest('form')!
        .querySelector<HTMLButtonElement>('[type=submit]')!
        .click();
      await harness.fixture.whenStable();
    };

    await fill();
    server.expectOne({ method: 'PUT', url: '/api/me/password' }).flush(
      {
        message: 'x',
        errors: { current_password: ['La contraseña no es correcta.'] },
      },
      { status: 422, statusText: 'Unprocessable' },
    );
    await vi.waitFor(() => expect(text()).toContain('La contraseña no es correcta.'));

    await fill();
    const request = server.expectOne('/api/me/password');
    expect(request.request.body).toEqual({
      current_password: 'secreta123',
      password: 'otra-secreta',
    });
    request.flush(null, { status: 204, statusText: 'No Content' });
    await vi.waitFor(() => expect(text()).toContain('Cambiamos tu contraseña.'));
    expect(input('input[autocomplete=current-password]').value).toBe('');
    expect(text()).not.toContain('Escribe tu contraseña actual.');
  });

  it('shows the way to the accounts only to admins', async () => {
    await open(USER);
    expect(page().querySelector('[href="/usuarios"]')).toBeNull();

    await router.navigateByUrl('/');
    await open({ ...USER, is_admin: true });
    expect(page().querySelector('[href="/usuarios"]')).not.toBeNull();
  });

  it('signs out', async () => {
    await open(USER);
    Array.from(page().querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Cerrar sesión'))!
      .click();
    server.expectOne('/api/auth/logout').flush(null, { status: 204, statusText: 'No Content' });
    await vi.waitFor(() => expect(router.url).toBe('/entrar'));
    expect(TestBed.inject(Session).isSignedIn()).toBe(false);
  });
});

describe('WelcomePage', () => {
  const SUGGESTED = THEMES[0];
  const preview = () => page().querySelector<HTMLElement>('[data-theme]')!.dataset;
  const press = async (label: string) => {
    Array.from(page().querySelectorAll('button'))
      .find((button) => button.textContent?.includes(label))!
      .click();
    await harness.fixture.whenStable();
  };
  const update = () => server.expectOne({ method: 'PATCH', url: '/api/me' });

  async function open(user: Partial<User> = {}): Promise<void> {
    const signIn = TestBed.inject(Session).signIn({ email: USER.email, password: 'secreta123' });
    server.expectOne('/api/auth/login').flush({ data: { ...USER, theme_chosen: false, ...user } });
    await signIn;
    await harness.navigateByUrl('/bienvenida?volver=%2Frecetas%2F1');
  }

  it('wears the selected theme without saving it, and saves it when accepted', async () => {
    await open();
    expect(preview()['theme']).toBe(SUGGESTED.id);

    input('[value=matcha]').click();
    await harness.fixture.whenStable();
    expect({ ...preview() }).toEqual({ theme: 'matcha', font: 'cuaderno' });
    server.expectNone('/api/me');

    await press('Usar este tema');
    const request = update();
    expect(request.request.body).toEqual({
      theme_id: 'matcha',
      font_id: 'cuaderno',
      theme_chosen: true,
    });
    request.flush({ data: { ...USER, theme_id: 'matcha', font_id: 'cuaderno' } });
    await vi.waitFor(() => expect(router.url).toBe('/recetas/1'));
  });

  it('starts from the theme and font the person had already picked', async () => {
    await open({ theme_id: 'moras', font_id: 'clarita' });
    expect({ ...preview() }).toEqual({ theme: 'moras', font: 'clarita' });
  });

  it('lets the person go on without choosing, even if the API fails', async () => {
    await open();
    await press('Ahora no');
    const request = update();
    expect(request.request.body).toEqual({ theme_chosen: true });
    request.flush(null, { status: 503, statusText: 'Unavailable' });

    await vi.waitFor(() => expect(router.url).toBe('/recetas/1'));
    expect(TestBed.inject(Session).user()?.theme_id).toBe('fresita');
  });

  it('explains when the theme could not be saved', async () => {
    await open();
    await press('Usar este tema');
    update().flush(null, { status: 503, statusText: 'Unavailable' });
    await vi.waitFor(() => expect(page().querySelector('[role=alert]')).not.toBeNull());
    expect(router.url).toContain('/bienvenida');
  });
});
