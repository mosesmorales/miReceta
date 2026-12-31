import { DOCUMENT } from '@angular/common';
import { Component, Injector, afterNextRender, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { InstallApp } from './core/install/install-app';
import { Session } from './core/session/session';
import { AppUpdate } from './core/update/app-update';
import { FontId, applyFont } from './shared/fonts/fonts';
import { LoadingPot } from './shared/scene/loading-pot';

/** The pairing of Aesthetic, the theme people see before they have an account. */
const GUEST_FONT: FontId = 'elegante';

@Component({
  imports: [LoadingPot, RouterOutlet],
  selector: 'app-root',
  template: `
    @if (starting()) {
      <app-loading-pot text="Abriendo la cocina…" />
    }
    <router-outlet />
  `,
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private currentPath: string | null = null;

  /** The API can take a few seconds to wake up, and until then there is no page to show. */
  protected readonly starting = signal(true);

  constructor() {
    const session = inject(Session);
    inject(AppUpdate);
    // The browser offers to install only once, soon after loading: it has to be heard from the start.
    inject(InstallApp);
    effect(() => {
      this.applyTheme(session.user()?.theme_id ?? null);
      // Until the first page is ready the account may still be loading, and it can use another font.
      const guestFont = this.starting() ? null : GUEST_FONT;
      applyFont(this.document.documentElement, session.user()?.font_id ?? guestFont);
    });

    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        takeUntilDestroyed(),
      )
      .subscribe((path) => {
        this.starting.set(false);
        if (this.currentPath !== null && this.currentPath !== path) {
          this.focusPage();
        }
        this.currentPath = path;
      });
  }

  /** Without an account, the site keeps the theme the styles bring by default. */
  private applyTheme(theme: string | null): void {
    const root = this.document.documentElement;
    if (theme) {
      root.dataset['theme'] = theme;
    } else {
      delete root.dataset['theme'];
    }
    this.paintStatusBar(getComputedStyle(root).getPropertyValue('--bg').trim());
  }

  /** In the installed app, the bar of the phone continues the color of the page. */
  private paintStatusBar(color: string): void {
    if (color) {
      this.document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
    }
  }

  /** Changing pages does not reload, so the focus is moved for keyboards and screen readers. */
  private focusPage(): void {
    afterNextRender(
      () => {
        const main = this.document.querySelector('main');
        // The page was reused, as when a new recipe gets its address: do not interrupt the typing.
        if (main?.contains(this.document.activeElement)) {
          return;
        }
        main?.setAttribute('tabindex', '-1');
        main?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
