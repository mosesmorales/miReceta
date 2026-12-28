import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiError } from '../../core/api/api-error';
import { RETURN_PARAM, safeReturnUrl } from '../../core/navigation/return-url';
import { Session } from '../../core/session/session';
import { WindowLight } from '../../shared/scene/window-light';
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
  imports: [Button, Notice, ThemePicker, WindowLight],
  template: `
    <div
      class="wall"
      [attr.data-theme]="theme()"
      [attr.data-font]="look().font_id ?? session.user()?.font_id"
    >
      <app-window-light />
      <div class="content">
        <h1 class="text-4xl leading-tight font-semibold md:text-6xl">¿Cómo quieres tu cocina?</h1>
        <p class="mt-3 mb-6 text-muted md:mb-10 md:text-xl">
          Elige el tema que más te guste. Puedes cambiarlo cuando quieras en Ajustes.
        </p>
        <app-theme-picker [value]="theme()" (valueChange)="choose($event)" />
        @if (error(); as message) {
          <app-notice kind="error" class="mt-6">{{ message }}</app-notice>
        }
      </div>
      <div class="actions">
        <div class="flex flex-wrap gap-3">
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
  styles: `
    .wall {
      position: relative;
      display: grid;
      min-height: 100dvh;
      align-content: space-between;
      background: var(--wall);
      color: var(--text);
    }

    .content {
      position: relative;
      width: 100%;
      max-width: 72rem;
      margin-inline: auto;
      padding: 2rem 1rem 1.5rem;
    }

    .actions {
      position: sticky;
      z-index: 1;
      bottom: 0.75rem;
      width: calc(100% - 1.5rem);
      max-width: 30rem;
      margin: 0 auto 0.75rem;
      padding: 0.75rem;
      border-radius: var(--radius-sheet);
      background: var(--surface-raised);
      box-shadow: var(--elevation-3);
    }

    @media (width >= 48rem) {
      .wall {
        align-content: center;
      }

      .content {
        padding: 3rem 2rem 2.5rem;
        text-align: center;
      }

      .actions {
        width: fit-content;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .content {
        animation: rise 0.8s var(--ease-soft) backwards;
      }
    }

    @keyframes rise {
      from {
        opacity: 0;
        translate: 0 1.25rem;
      }
    }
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
