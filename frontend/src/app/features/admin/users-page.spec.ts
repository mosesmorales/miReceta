import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { apiErrorInterceptor } from '../../core/api/api-interceptors';
import { Account, UsersPage } from './users-page';

const ANA: Account = {
  id: '02',
  name: 'Ana',
  email: 'ana@example.com',
  is_admin: false,
  recipe_count: 1,
  created_at: '2026-12-28T18:00:00Z',
};
const BOSS: Account = { ...ANA, id: '01', name: 'Jefa', email: 'jefa@example.com', is_admin: true };

describe('UsersPage', () => {
  let server: HttpTestingController;
  let fixture: ComponentFixture<UsersPage>;
  let page: HTMLElement;

  const listRequest = () => server.expectOne(({ url }) => url === '/api/admin/users');
  const answer = async (data: Account[], next_cursor: string | null = null) => {
    const request = listRequest();
    request.flush({ data, meta: { next_cursor } });
    await fixture.whenStable();
    return request.request.params;
  };
  const press = async (label: string) => {
    const button = await vi.waitFor(() => {
      const found = Array.from(page.querySelectorAll('button')).find(
        (button) => (button.getAttribute('aria-label') ?? button.textContent.trim()) === label,
      );
      expect(found?.disabled).toBe(false);
      return found!;
    });
    button.click();
    await fixture.whenStable();
  };
  const shows = (text: string) => vi.waitFor(() => expect(page.textContent).toContain(text));

  beforeEach(async () => {
    // jsdom does not implement modal dialogs.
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
        provideRouter([]),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(UsersPage);
    page = fixture.nativeElement as HTMLElement;
    await answer([ANA, BOSS]);
    await shows('2 cuentas');
  });

  afterEach(() => server.verify());

  it('lists the accounts and leaves the ones of admins alone', () => {
    const [ana, boss] = Array.from(page.querySelectorAll('li'));
    expect(ana.textContent).toContain('ana@example.com');
    expect(ana.textContent).toContain('1 receta,');
    expect(ana.querySelectorAll('button')).toHaveLength(2);
    expect(boss.querySelectorAll('button')).toHaveLength(0);
  });

  it('searches, and adds the next page', async () => {
    page.querySelector('input')!.value = ' a ';
    await press('Buscar');
    expect((await answer([ANA], 'next')).get('search')).toBe('a');

    await press('Ver más cuentas');
    const params = await answer([BOSS]);
    expect([params.get('search'), params.get('cursor')]).toEqual(['a', 'next']);
    await vi.waitFor(() => expect(page.querySelectorAll('li')).toHaveLength(2));
  });

  it('shows the new password only after confirming, and forgets it for the next account', async () => {
    await press('Restaurar la contraseña de Ana');
    await press('Restaurar contraseña');
    server
      .expectOne({ method: 'POST', url: '/api/admin/users/02/password' })
      .flush({ data: { password: 'abcd-efgh-jkmn' } });
    await shows('abcd-efgh-jkmn');

    await press('Listo');
    await press('Restaurar la contraseña de Ana');
    expect(page.textContent).not.toContain('abcd-efgh-jkmn');
  });

  it('keeps the account when it cannot be deleted, and removes it when it can', async () => {
    const request = () => server.expectOne({ method: 'DELETE', url: '/api/admin/users/02' });
    await press('Borrar la cuenta de Ana');
    await press('Borrar cuenta');
    request().flush(null, { status: 503, statusText: 'Unavailable' });
    await shows('Algo salió mal');
    expect(page.querySelectorAll('li')).toHaveLength(2);

    await press('Borrar cuenta');
    request().flush(null, { status: 204, statusText: 'No Content' });
    await shows('Borramos la cuenta de Ana.');
    expect(page.querySelectorAll('li')).toHaveLength(1);
  });
});
