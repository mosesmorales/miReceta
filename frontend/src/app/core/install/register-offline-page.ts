import { isDevMode } from '@angular/core';

/**
 * Turns on public/sw.js, which only shows a page when there is no connection. While developing it
 * stays off, to not hide that the local server is down.
 */
export function registerOfflinePage(): void {
  if (isDevMode() || !('serviceWorker' in navigator)) {
    return;
  }
  // After loading, to leave the connection to the page. Without it the site works the same.
  addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
