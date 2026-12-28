import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StatusPage } from './status-page';

describe('StatusPage', () => {
  async function render(respond: (http: HttpTestingController) => void): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(StatusPage);
    fixture.detectChanges();
    respond(TestBed.inject(HttpTestingController));
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('says everything is ready with the data from the API', async () => {
    const page = await render((http) =>
      http.expectOne('/api/health').flush({
        status: 'ok',
        checks: { database: 'ok', storage: 'ok' },
        database_version: '18.1',
        database_time: '2026-12-28T18:00:00Z',
      }),
    );

    expect(page.textContent).toContain('Todo listo');
    expect(page.textContent).toContain('Postgres 18.1');
  });

  it('offers to retry when the API fails', async () => {
    const page = await render((http) =>
      http
        .expectOne('/api/health')
        .flush({ status: 'error' }, { status: 503, statusText: 'Service Unavailable' }),
    );

    expect(page.querySelector('[role=alert]')).not.toBeNull();
    expect(page.querySelector('button')?.textContent).toContain('Reintentar');
  });
});
