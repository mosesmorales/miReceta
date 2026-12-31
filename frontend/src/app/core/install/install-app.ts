import { DOCUMENT } from '@angular/common';
import { DestroyRef, Service, computed, inject, signal } from '@angular/core';

/** Only Chrome and its relatives have it, and TypeScript does not know it. */
export interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallPlatform = 'android' | 'ios' | 'other';

/** Puts the site on the home screen of the phone, as one more app. */
@Service()
export class InstallApp {
  private readonly window = inject(DOCUMENT).defaultView!;
  private readonly promptEvent = signal<InstallPromptEvent | null>(null);
  private readonly installed = signal(this.runsAsApp());

  readonly platform = platformOf(this.window.navigator);
  /** On a computer there are no steps to show: it depends on the browser offering it. */
  readonly available = computed(
    () => !this.installed() && (this.platform !== 'other' || this.promptEvent() !== null),
  );

  constructor() {
    const onPrompt = (event: Event) => {
      // Chrome would show its own banner, and the button of the site takes its place.
      event.preventDefault();
      this.promptEvent.set(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      this.promptEvent.set(null);
      this.installed.set(true);
    };
    this.window.addEventListener('beforeinstallprompt', onPrompt);
    this.window.addEventListener('appinstalled', onInstalled);
    inject(DestroyRef).onDestroy(() => {
      this.window.removeEventListener('beforeinstallprompt', onPrompt);
      this.window.removeEventListener('appinstalled', onInstalled);
    });
  }

  /**
   * Opens the dialog of the browser. Answers false when there is none, and then the person has to do
   * it from the menu: always on an iPhone, and on Android until Chrome decides to offer it.
   */
  async prompt(): Promise<boolean> {
    const event = this.promptEvent();
    if (!event) {
      return false;
    }
    // Each event works once. If the person says no, Chrome may send another one later.
    this.promptEvent.set(null);
    try {
      await event.prompt();
      return true;
    } catch {
      return false;
    }
  }

  private runsAsApp(): boolean {
    return (
      this.window.matchMedia?.('(display-mode: standalone)').matches ||
      (this.window.navigator as { standalone?: boolean }).standalone === true
    );
  }
}

function platformOf({ userAgent, maxTouchPoints }: Navigator): InstallPlatform {
  if (/android/i.test(userAgent)) {
    return 'android';
  }
  // An iPad says it is a Mac, but no Mac has a touch screen.
  const isIpad = userAgent.includes('Macintosh') && maxTouchPoints > 1;
  return isIpad || /iphone|ipad|ipod/i.test(userAgent) ? 'ios' : 'other';
}
