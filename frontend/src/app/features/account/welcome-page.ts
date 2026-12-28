import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiError } from '../../core/api/api-error';
import { RETURN_PARAM, safeReturnUrl } from '../../core/navigation/return-url';
import { Session } from '../../core/session/session';
import { Button } from '../../shared/ui/button';
import { Notice } from '../../shared/ui/notice';
import { ThemePicker } from '../../shared/ui/theme-picker';
import { THEMES, ThemeId } from '../../shared/ui/themes';
import { changeTheme } from './look';

const SUGGESTED: ThemeId = THEMES[0].id;
/** Theme the API gave to every account before asking. Nobody with another one got it by default. */
const UNASKED: ThemeId = 'fresita';

/** Asks once which theme to use. The page wears the selected one, but nothing is saved until then. */
@Component({
  selector: 'app-welcome-page',
  imports: [Button, Notice, ThemePicker],
  template: `
    <div
      class="min-h-dvh bg-bg text-text"
      [attr.data-theme]="theme()"
      [attr.data-font]="look().font_id ?? session.user()?.font_id"
    >
      <div class="mx-auto max-w-4xl px-4 pt-8 md:px-8 md:pt-16">
        <h1 class="text-3xl leading-tight font-semibold md:text-4xl">¿Cómo quieres tu cocina?</h1>
        <p class="mt-2 mb-6 text-muted">
          Elige el tema que más te guste. Puedes cambiarlo cuando quieras en Ajustes.
        </p>
        <app-theme-picker [value]="theme()" (valueChange)="choose($event)" />
        @if (error(); as message) {
          <app-notice kind="error" class="mt-6">{{ message }}</app-notice>
        }
      </div>
      <div class="sticky bottom-0 mt-4 bg-bg">
        <div class="mx-auto flex max-w-4xl flex-wrap gap-3 px-4 py-4 md:px-8">
          <button
            appButton
            type="button"
            class="grow md:grow-0"
            [loading]="saving()"
            (click)="save()"
          >
            {{ saving() ? 'Guardando…' : 'Usar este tema' }}
          </button>
          <button appButton type="button" variant="ghost" [disabled]="saving()" (click)="skip()">
            Ahora no
          </button>
        </div>
      </div>
    </div>
  `,
})
export class WelcomePage {
  protected readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly theme = signal<ThemeId>(this.initialTheme());
  protected readonly look = computed(() => changeTheme(this.theme(), this.session.user() ?? {}));
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  protected choose(theme: ThemeId | null): void {
    if (theme) {
      this.theme.set(theme);
    }
  }

  protected async save(): Promise<void> {
    this.saving.set(true);
    this.error.set('');
    try {
      await this.session.update({ ...this.look(), theme_chosen: true });
      await this.leave();
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error;
      }
      this.error.set(error.message);
    } finally {
      this.saving.set(false);
    }
  }

  protected async skip(): Promise<void> {
    this.session.skipThemeChoice();
    await this.leave();
  }

  /** Someone who already picked a theme in the settings starts from theirs. */
  private initialTheme(): ThemeId {
    const current = this.session.user()?.theme_id;
    return !current || current === UNASKED ? SUGGESTED : current;
  }

  private leave(): Promise<boolean> {
    return this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParams[RETURN_PARAM]));
  }
}
