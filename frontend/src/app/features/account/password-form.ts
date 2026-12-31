import { Component, inject, linkedSignal, signal } from '@angular/core';
import { required } from '@angular/forms/signals';
import { Session } from '../../core/session/session';
import { Button } from '../../shared/ui/button';
import { Notice } from '../../shared/ui/notice';
import { AccountForm, newPasswordRules } from './account-form';
import { PasswordField } from './password-field';

const EMPTY = { current_password: '', password: '' };

/** Changes the password, also the random one that an admin gives. */
@Component({
  selector: 'app-password-form',
  imports: [Button, Notice, PasswordField],
  template: `
    <form novalidate class="grid gap-5" (submit)="save($event)">
      <app-password-field
        label="Contraseña actual"
        autocomplete="current-password"
        [field]="form.fields.current_password"
        [error]="form.error('current_password')"
      />
      <app-password-field
        label="Contraseña nueva"
        hint="Al menos 8 caracteres."
        autocomplete="new-password"
        [field]="form.fields.password"
        [error]="form.error('password')"
      />
      @if (form.message(); as message) {
        <app-notice kind="error">{{ message }}</app-notice>
      }
      @if (saved()) {
        <app-notice kind="success">Cambiamos tu contraseña.</app-notice>
      }
      <button appButton type="submit" class="justify-self-start" [loading]="form.submitting()">
        {{ form.submitting() ? 'Cambiando…' : 'Cambiar contraseña' }}
      </button>
    </form>
  `,
})
export class PasswordForm {
  private readonly session = inject(Session);

  private readonly model = signal(EMPTY);
  protected readonly form = new AccountForm(this.model, (path) => {
    required(path.current_password, { message: 'Escribe tu contraseña actual.' });
    newPasswordRules(path.password);
  });
  protected readonly saved = linkedSignal({ source: this.model, computation: () => false });

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    if (await this.form.submit((passwords) => this.session.changePassword(passwords))) {
      this.form.fields().reset(EMPTY);
      this.saved.set(true);
    }
  }
}
