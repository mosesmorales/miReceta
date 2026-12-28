import { DOCUMENT } from '@angular/common';
import { DestroyRef, Service, inject, signal } from '@angular/core';

/**
 * `needs-tap`: refused without a tap, which is what Safari asks for. `unavailable`: the browser can't
 * do it, or refused it even with a tap, as with a low battery.
 */
export type ScreenLockState = 'pending' | 'on' | 'needs-tap' | 'unavailable';

/** Keeps the screen on while the page that provides it is open. */
@Service({ autoProvided: false })
export class ScreenLock {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<ScreenLockState>('pending');
  private sentinel: WakeLockSentinel | null = null;
  private requesting = false;
  private closed = false;

  readonly state = this.current.asReadonly();

  constructor() {
    // The browser drops the lock whenever the page is hidden.
    const onVisible = () => void this.request();
    this.document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      this.closed = true;
      this.document.removeEventListener('visibilitychange', onVisible);
      void this.sentinel?.release();
    });
    void this.request();
  }

  /** The page calls this again with every tap, in case it was refused before. */
  async request({ byTap = false } = {}): Promise<void> {
    const wakeLock = this.wakeLock();
    if (!wakeLock) {
      this.current.set('unavailable');
      return;
    }
    if (this.sentinel || this.requesting || this.document.visibilityState !== 'visible') {
      return;
    }

    this.requesting = true;
    try {
      const sentinel = await wakeLock.request('screen');
      if (this.closed) {
        void sentinel.release();
        return;
      }
      this.sentinel = sentinel;
      this.current.set('on');
      sentinel.addEventListener('release', () => this.onRelease());
    } catch {
      this.current.set(byTap ? 'unavailable' : 'needs-tap');
    } finally {
      this.requesting = false;
    }
  }

  private onRelease(): void {
    this.sentinel = null;
    // While hidden there is nothing to warn about: it is requested again on the way back.
    if (!this.closed && this.document.visibilityState === 'visible') {
      this.current.set('needs-tap');
    }
  }

  /** Missing in old browsers and outside HTTPS, although the types say it is always there. */
  private wakeLock(): WakeLock | undefined {
    return (this.document.defaultView?.navigator as { wakeLock?: WakeLock } | undefined)?.wakeLock;
  }
}
