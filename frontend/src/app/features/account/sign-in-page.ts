import { Component, inject, signal } from '@angular/core';
import { FormField, email, required } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RETURN_PARAM, safeReturnUrl } from '../../core/navigation/return-url';
import { Session } from '../../core/session/session';
import { Button } from '../../shared/ui/button';
import { Control, Field } from '../../shared/ui/field';
import { Notice } from '../../shared/ui/notice';
import { AccountForm } from './account-form';
import { AccountFrame } from './account-frame';
import { PasswordField } from './password-field';

@Component({
  selector: 'app-sign-in-page',
  imports: [AccountFrame, Button, Control, Field, FormField, Notice, PasswordField, RouterLink],
  template: `
    <app-account-frame heading="Entrar" text="Tus recetas te están esperando.">
      <form novalidate class="grid gap-4" (submit)="submit($event)">
        <app-field label="Correo" [error]="form.error('email')">
          <svg fieldIcon viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18v12H3zM3 7l9 7 9-7" />
          </svg>
          <input
            appControl
            type="email"
            autocomplete="username"
            autocapitalize="none"
            [formField]="form.fields.email"
          />
        </app-field>
        <app-password-field
          autocomplete="current-password"
          [field]="form.fields.password"
          [error]="form.error('password')"
        />
        @if (form.message(); as message) {
          <app-notice kind="error">{{ message }}</app-notice>
        }
        <button appButton type="submit" class="mt-2" [loading]="form.submitting()">
          {{ form.submitting() ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
      <p class="mt-6 text-center">
        ¿Todavía no tienes cuenta?
        <a
          routerLink="/registro"
          queryParamsHandling="preserve"
          class="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4"
          >Crea una</a
        >
      </p>
    </app-account-frame>
  `,
})
export class SignInPage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = new AccountForm(signal({ email: '', password: '' }), (path) => {
    required(path.email, { message: 'Escribe tu correo.' });
    email(path.email, { message: 'Revisa el correo: parece incompleto.' });
    required(path.password, { message: 'Escribe tu contraseña.' });
  });

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (await this.form.submit((credentials) => this.session.signIn(credentials))) {
      await this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParams[RETURN_PARAM]));
    }
  }
}
