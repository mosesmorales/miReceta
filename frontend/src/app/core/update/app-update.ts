import { DOCUMENT } from '@angular/common';
import { DestroyRef, InjectionToken, Service, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationError, Router } from '@angular/router';

/** Loads a whole page. Apart so that the tests can replace it: jsdom does not navigate. */
export const OPEN_PAGE = new InjectionToken<(url: string) => void>('OPEN_PAGE', {
  factory: () => {
    const { location } = inject(DOCUMENT).defaultView!;
    return (url) => location.assign(url);
  },
});

/**
 * The phone keeps the installed app open for days, and it would go on with the version it started
 * with. This looks for a new one each time the person comes back, and loads it in the pantry, where
 * there is never anything half written.
 */
@Service()
export class AppUpdate {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly openPage = inject(OPEN_PAGE);
  private readonly current = versionOf(this.document.documentElement.outerHTML);
  private outdated = false;

  constructor() {
    const onVisible = () => {
      if (this.document.visibilityState === 'visible') {
        void this.checkOnReturn();
      }
    };
    this.document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() =>
      this.document.removeEventListener('visibilitychange', onVisible),
    );

    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.updateInPantry();
      } else if (event instanceof NavigationError) {
        void this.recover(event.url);
      }
    });
  }

  private async checkOnReturn(): Promise<void> {
    await this.check();
    this.updateInPantry();
  }

  private updateInPantry(): void {
    if (this.outdated && this.router.url.split(/[?#]/)[0] === '/') {
      this.openPage(this.router.url);
    }
  }

  /** A page that was not loaded yet no longer exists on the server once there is a new version. */
  private async recover(url: string): Promise<void> {
    await this.check();
    if (this.outdated) {
      this.openPage(url);
    }
  }

  private async check(): Promise<void> {
    if (this.outdated) {
      return;
    }
    try {
      const response = await fetch('/index.html', { cache: 'no-store' });
      const latest = response.ok ? versionOf(await response.text()) : '';
      this.outdated = latest !== '' && latest !== this.current;
    } catch {
      // Without a connection there is nothing to update.
    }
  }
}

/** The build puts a hash in these names. Without one, as in development, there are no versions. */
function versionOf(html: string): string {
  const files = html.match(/\b(?:main|styles)-[\w-]+\.(?:js|css)\b/g) ?? [];
  return [...new Set(files)].sort().join();
}
