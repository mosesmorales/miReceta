import { DOCUMENT } from '@angular/common';
import { DestroyRef, Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { Alarm } from './alarm';

const TICK_MS = 250;

/** What is stored of a timer. It keeps the time it ends, so it stays right if the phone sleeps. */
interface SavedTimer {
  /** Number of the step, from 1. There is at most one timer per step. */
  step: number;
  /** Milliseconds since 1970, or null while paused. */
  endsAt: number | null;
  /** Milliseconds that were left when it was paused. */
  left: number;
}

export interface CookTimer {
  step: number;
  secondsLeft: number;
  state: 'running' | 'paused' | 'done';
}

/** The timers of the recipe being cooked. They survive a reload of the page, in the same tab. */
@Service({ autoProvided: false })
export class CookTimers {
  private readonly alarm = inject(Alarm);
  private readonly storage = inject(DOCUMENT).defaultView?.sessionStorage;
  private readonly saved = signal<SavedTimer[]>([]);
  private readonly now = signal(Date.now());
  private storageKey: string | null = null;

  readonly timers = computed<CookTimer[]>(() =>
    this.saved().map(({ step, endsAt, left }) => {
      const secondsLeft = Math.ceil((endsAt === null ? left : endsAt - this.now()) / 1000);
      const running = secondsLeft > 0 ? 'running' : 'done';
      return {
        step,
        secondsLeft: Math.max(0, secondsLeft),
        state: endsAt === null ? 'paused' : running,
      };
    }),
  );
  readonly running = computed(() => this.timers().some(({ state }) => state === 'running'));
  /** Some timer still has time left, even if it is paused. */
  readonly unfinished = computed(() => this.timers().some(({ state }) => state !== 'done'));
  private readonly doneCount = computed(
    () => this.timers().filter(({ state }) => state === 'done').length,
  );

  constructor() {
    effect((onCleanup) => {
      if (this.running()) {
        const interval = setInterval(() => this.now.set(Date.now()), TICK_MS);
        onCleanup(() => clearInterval(interval));
      }
    });
    effect(() => {
      if (this.doneCount() > 0) {
        this.alarm.start();
      } else {
        this.alarm.stop();
      }
    });
    inject(DestroyRef).onDestroy(() => this.alarm.stop());
  }

  /** The key changes with each version of the recipe, because its steps may have moved. */
  open(key: string): void {
    this.storageKey = `cook-timers:${key}`;
    this.now.set(Date.now());
    this.saved.set(this.read());
  }

  start(step: number, seconds: number): void {
    this.replace(step, { step, endsAt: Date.now() + seconds * 1000, left: 0 });
  }

  pause(step: number): void {
    this.change(step, ({ endsAt, left }) => ({
      endsAt: null,
      left: endsAt === null ? left : Math.max(1, endsAt - Date.now()),
    }));
  }

  resume(step: number): void {
    this.change(step, ({ left }) => ({ endsAt: Date.now() + left, left: 0 }));
  }

  /** On a timer that already ended, it starts counting again from the added time. */
  addMinute(step: number): void {
    this.change(step, ({ endsAt, left }) =>
      endsAt === null
        ? { endsAt, left: left + 60_000 }
        : { endsAt: Math.max(endsAt, Date.now()) + 60_000, left },
    );
  }

  remove(step: number): void {
    this.replace(step, null);
  }

  clear(): void {
    this.save([]);
  }

  private change(step: number, change: (timer: SavedTimer) => Omit<SavedTimer, 'step'>): void {
    const timer = untracked(this.saved).find((saved) => saved.step === step);
    if (timer) {
      this.replace(step, { step, ...change(timer) });
    }
  }

  private replace(step: number, timer: SavedTimer | null): void {
    const others = untracked(this.saved).filter((saved) => saved.step !== step);
    this.save([...others, ...(timer ? [timer] : [])].sort((a, b) => a.step - b.step));
  }

  private save(timers: SavedTimer[]): void {
    this.now.set(Date.now());
    this.saved.set(timers);
    try {
      this.storage?.setItem(this.storageKey!, JSON.stringify(timers));
    } catch {
      // Full or blocked storage only means that a reload loses the timers.
    }
  }

  private read(): SavedTimer[] {
    try {
      return JSON.parse(this.storage?.getItem(this.storageKey!) ?? '[]') as SavedTimer[];
    } catch {
      return [];
    }
  }
}
