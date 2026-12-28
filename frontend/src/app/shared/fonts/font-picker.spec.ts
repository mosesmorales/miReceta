import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { disabled, form, FormField } from '@angular/forms/signals';
import { FontPicker } from './font-picker';
import type { FontId } from './fonts';

@Component({
  imports: [FontPicker, FormField],
  template: `
    <app-font-picker [(value)]="account" />
    <app-font-picker legend="Letra de la receta" [formField]="recipe.fontId" />
  `,
})
class Host {
  readonly account = signal<FontId | null>('redondita');
  readonly locked = signal(false);
  readonly model = signal<{ fontId: FontId | null }>({ fontId: null });
  readonly recipe = form(this.model, (path) => disabled(path.fontId, () => this.locked()));
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const [account, recipe] = Array.from(
    (fixture.nativeElement as HTMLElement).querySelectorAll('fieldset'),
  );
  const checked = (group: Element) => group.querySelector<HTMLInputElement>(':checked')?.value;
  return { fixture, host: fixture.componentInstance, account, recipe, checked };
}

describe('FontPicker', () => {
  it('writes each name in its own pairing', async () => {
    const { account } = await setup();
    const options = Array.from(account.querySelectorAll('label'));
    expect(options.map((label) => [label.dataset['font'], label.textContent?.trim()])).toEqual([
      ['elegante', 'Elegante'],
      ['redondita', 'Redondita'],
      ['cuaderno', 'Cuaderno'],
      ['caricatura', 'Caricatura'],
      ['pasteleria', 'Pastelería'],
      ['maquina', 'Máquina de escribir'],
      ['clarita', 'Clarita'],
    ]);
  });

  it('updates the value without touching another picker on the page', async () => {
    const { fixture, host, account, recipe, checked } = await setup();
    recipe.querySelector<HTMLInputElement>('[value=maquina]')!.click();
    await fixture.whenStable();
    expect(host.model().fontId).toBe('maquina');
    expect(host.account()).toBe('redondita');
    expect(checked(account)).toBe('redondita');
  });

  it('follows the form: value from outside, touched and disabled', async () => {
    const { fixture, host, recipe, checked } = await setup();
    expect(checked(recipe)).toBeUndefined();

    host.model.set({ fontId: 'clarita' });
    recipe.querySelector('input')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await fixture.whenStable();
    expect(checked(recipe)).toBe('clarita');
    expect(host.recipe.fontId().touched()).toBe(true);

    host.locked.set(true);
    await fixture.whenStable();
    expect(recipe.disabled).toBe(true);
  });
});
