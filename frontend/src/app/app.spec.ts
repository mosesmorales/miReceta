import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { Session, User } from './core/session/session';

@Component({ template: '<main>Página</main>' })
class TestPage {}

@Component({ template: '<main><input /></main>' })
class FormPage {}

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'a', component: TestPage },
          { path: 'b', component: TestPage },
          { path: 'form/:id', component: FormPage },
        ]),
      ],
    });
  });

  it('says it is opening until the first page is ready', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('[role=status]')).not.toBeNull();

    await TestBed.inject(Router).navigateByUrl('/a');
    await fixture.whenStable();
    expect(page.querySelector('[role=status]')).toBeNull();
    expect(page.textContent).toContain('Página');
  });

  it('waits for the first page before choosing the font of guests', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(document.documentElement.dataset['font']).toBeUndefined();

    await TestBed.inject(Router).navigateByUrl('/a');
    await fixture.whenStable();
    expect(document.documentElement.dataset['font']).toBe('redondita');
  });

  it('moves the focus to the new page, but not to the first one', async () => {
    const fixture = TestBed.createComponent(App);
    document.body.append(fixture.nativeElement as HTMLElement);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/a');
    await fixture.whenStable();
    expect(document.activeElement?.tagName).toBe('BODY');

    await router.navigateByUrl('/b');
    await fixture.whenStable();
    expect(document.activeElement?.tagName).toBe('MAIN');
  });

  it('keeps the focus in a field when the address changes but the page stays', async () => {
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/form/1');
    await fixture.whenStable();
    const field = page.querySelector('input');
    field?.focus();

    await router.navigateByUrl('/form/2');
    await fixture.whenStable();
    expect(document.activeElement).toBe(field);

    await router.navigateByUrl('/a');
    await fixture.whenStable();
    expect(document.activeElement?.tagName).toBe('MAIN');
  });

  it('uses the theme and font of the account and removes them after signing out', async () => {
    const fixture = TestBed.createComponent(App);
    const session = TestBed.inject(Session);
    const loaded = session.load();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/me')
      .flush({ data: { theme_id: 'matcha', font_id: 'maquina' } as User });
    await loaded;
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('matcha');
    expect(document.documentElement.dataset['font']).toBe('maquina');

    session.end();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBeUndefined();
    expect(document.documentElement.dataset['font']).toBeUndefined();
  });
});
