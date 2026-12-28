import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiError } from './api-error';
import { apiErrorInterceptor, csrfInterceptor } from './api-interceptors';

const CSRF_URL = '/api/sanctum/csrf-cookie';

describe('API interceptors', () => {
  let http: HttpClient;
  let server: HttpTestingController;

  const setCookie = (token: string) => (document.cookie = `XSRF-TOKEN=${token}; path=/`);
  const clearCookie = () => (document.cookie = 'XSRF-TOKEN=; path=/; max-age=0');

  beforeEach(() => {
    clearCookie();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor, csrfInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    server.verify();
    clearCookie();
  });

  it('asks for the CSRF cookie before the first write', async () => {
    const saved = firstValueFrom(http.post('/api/recipes', {}));
    setCookie('first');
    server.expectOne(CSRF_URL).flush(null);

    const write = server.expectOne('/api/recipes');
    expect(write.request.headers.get('X-XSRF-TOKEN')).toBe('first');
    write.flush({ id: 1 });
    expect(await saved).toEqual({ id: 1 });
  });

  it('renews an expired token and repeats the write once', async () => {
    setCookie('old');
    const saved = firstValueFrom(http.put('/api/recipes/1', {}));
    server.expectOne('/api/recipes/1').flush(null, { status: 419, statusText: 'Expired' });
    setCookie('new');
    server.expectOne(CSRF_URL).flush(null);

    const retry = server.expectOne('/api/recipes/1');
    expect(retry.request.headers.get('X-XSRF-TOKEN')).toBe('new');
    retry.flush(null, { status: 419, statusText: 'Expired' });
    await expect(saved).rejects.toMatchObject({ status: 419 });
  });

  it('does not ask for the cookie to read', () => {
    http.get('/api/recipes').subscribe();
    server.expectOne('/api/recipes').flush([]);
  });

  it('turns validation failures into messages by field', async () => {
    const failed = firstValueFrom(http.get('/api/recipes')).catch((error: unknown) => error);
    server
      .expectOne('/api/recipes')
      .flush(
        { message: 'x', errors: { title: ['Escribe un título.', 'Otra'] } },
        { status: 422, statusText: 'Unprocessable' },
      );

    const error = (await failed) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.fieldErrors).toEqual({ title: 'Escribe un título.' });
  });

  it('explains a lost connection', async () => {
    const failed = firstValueFrom(http.get('/api/recipes'));
    server.expectOne('/api/recipes').error(new ProgressEvent('error'));

    await expect(failed).rejects.toMatchObject({
      status: 0,
      message: expect.stringContaining('internet') as string,
    });
  });
});
