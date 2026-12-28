import { DOCUMENT } from '@angular/common';
import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  template: `
    @if (starting()) {
      <p role="status" class="grid min-h-dvh place-items-center p-6">Abriendo la cocina…</p>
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

  /** Changing pages does not reload, so the focus is moved for keyboards and screen readers. */
  private focusPage(): void {
    afterNextRender(
      () => {
        const main = this.document.querySelector('main');
        main?.setAttribute('tabindex', '-1');
        main?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
