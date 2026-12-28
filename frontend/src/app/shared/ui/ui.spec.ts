import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Button } from './button';
import { Control, Field } from './field';
import { Jar } from './jar';
import { Notice } from './notice';
import { Sheet } from './sheet';
import { Shelf } from './shelf';

@Component({
  selector: 'app-test-host',
  imports: [Button, Control, Field, Jar, Notice, Sheet, Shelf],
  template: `
    <button type="button" appButton [loading]="loading()" (click)="clicks = clicks + 1">
      Guardar
    </button>
    <app-field label="Porciones" hint="Del 1 al 100" [error]="error()">
      <input appControl />
    </app-field>
    <app-shelf>
      <app-jar name="Flan" link="/r/1" [favorite]="true" (favoriteToggle)="toggles = toggles + 1" />
      <app-jar name="Atole" theme="matcha" />
    </app-shelf>
    <app-notice kind="error">Falló</app-notice>
    <app-sheet heading="Compartir" [(open)]="open">Contenido</app-sheet>
  `,
})
class TestHost {
  readonly loading = signal(false);
  readonly error = signal('');
  readonly open = signal(false);
  clicks = 0;
  toggles = 0;
}

describe('shared/ui', () => {
  let fixture: ComponentFixture<TestHost>;
  let root: HTMLElement;
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;

  beforeEach(async () => {
    // jsdom has the dialog element but not its modal mode.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(TestHost);
    root = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('blocks a button while it is loading', async () => {
    const button = find<HTMLButtonElement>('button[appButton]');
    button.click();
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    button.click();

    expect(fixture.componentInstance.clicks).toBe(1);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('connects the control to its label, hint and error', async () => {
    const control = find<HTMLInputElement>('input');
    const describedBy = () =>
      control
        .getAttribute('aria-describedby')!
        .split(' ')
        .map((id) => document.getElementById(id)!.textContent!.trim());

    expect(control.labels![0].textContent).toContain('Porciones');
    expect(describedBy()).toEqual(['Del 1 al 100']);
    expect(control.hasAttribute('aria-invalid')).toBe(false);

    fixture.componentInstance.error.set('Falta el número');
    await fixture.whenStable();

    expect(describedBy()).toEqual(['Del 1 al 100', 'Falta el número']);
    expect(control.getAttribute('aria-invalid')).toBe('true');
  });

  it('links a jar and reports its heart', () => {
    const jar = find('app-jar');
    expect(jar.getAttribute('role')).toBe('listitem');
    expect(jar.querySelector('a')!.getAttribute('href')).toBe('/r/1');

    const heart = jar.querySelector('button')!;
    heart.click();

    expect(heart.getAttribute('aria-pressed')).toBe('true');
    expect(fixture.componentInstance.toggles).toBe(1);
  });

  it('hides the heart and the link of a jar that has neither', () => {
    const jar = find('app-jar:last-child');
    expect(jar.textContent).toContain('Atole');
    expect(jar.querySelector('a, button')).toBeNull();
  });

  it('keeps the theme of a jar away from the shelf', () => {
    const jar = find('app-jar:last-child');
    expect(jar.hasAttribute('data-theme')).toBe(false);
    expect(jar.querySelector('[data-theme=matcha]')!.textContent).toContain('Atole');
  });

  it('announces an error notice right away', () => {
    expect(find('app-notice').getAttribute('role')).toBe('alert');
  });

  it('keeps the sheet and its model in step', async () => {
    const dialog = find<HTMLDialogElement>('dialog');
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(dialog.open).toBe(true);

    find<HTMLButtonElement>('dialog button').click();
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
    expect(fixture.componentInstance.open()).toBe(false);
  });
});
