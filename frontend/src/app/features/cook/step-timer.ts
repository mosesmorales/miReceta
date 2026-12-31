import { Component, computed, inject, input } from '@angular/core';
import { formatSeconds } from '../../shared/recipe/duration';
import { Button } from '../../shared/ui/button';
import { clockTime } from './clock-time';
import { CookTimers } from './cook-timers';

/** The timer of the step on screen, with all its controls. */
@Component({
  selector: 'app-step-timer',
  imports: [Button],
  template: `
    @if (timer(); as timer) {
      <div class="dial" [class.ringing]="timer.state === 'done'">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle class="ring" cx="60" cy="60" r="54" />
          <circle
            class="ring left"
            [class.smooth]="seconds() < smoothBelow"
            cx="60"
            cy="60"
            r="54"
            pathLength="100"
            [style.stroke-dashoffset]="100 - share()"
          />
        </svg>
        <p
          role="timer"
          class="time"
          [class.text-muted]="timer.state === 'paused'"
          [attr.aria-label]="'Temporizador del paso ' + step()"
        >
          {{ timer.state === 'done' ? '¡Tiempo!' : clock() }}
        </p>
      </div>
      <div class="flex flex-wrap justify-center gap-3">
        @switch (timer.state) {
          @case ('running') {
            <button appButton type="button" variant="secondary" (click)="timers.pause(step())">
              Pausar
            </button>
          }
          @case ('paused') {
            <button appButton type="button" (click)="timers.resume(step())">Seguir</button>
          }
          @case ('done') {
            <button appButton type="button" (click)="timers.remove(step())">Apagar</button>
          }
        }
        <button appButton type="button" variant="secondary" (click)="timers.addMinute(step())">
          +1 min
        </button>
        @if (timer.state !== 'done') {
          <button appButton type="button" variant="ghost" (click)="timers.remove(step())">
            Quitar
          </button>
        }
      </div>
    } @else {
      <button appButton type="button" variant="secondary" (click)="timers.start(step(), seconds())">
        <svg viewBox="0 0 24 24" class="size-7 shrink-0" aria-hidden="true">
          <path
            d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 9v4l2 2M9 2h6"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        Contar {{ duration() }}
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 1.25rem;
    }

    button {
      min-height: 3.5rem;
      font-size: 1.375rem;
    }

    path {
      stroke-width: var(--icon-stroke, 2.25);
    }

    .dial {
      display: grid;
      width: 11.5rem;
      aspect-ratio: 1;
      place-items: center;
      border-radius: 999px;
      box-shadow: var(--elevation-2);
    }

    .dial > * {
      grid-area: 1 / 1;
    }

    .dial svg {
      width: 100%;
      rotate: -90deg;
    }

    .ring {
      fill: none;
      stroke: color-mix(in srgb, var(--primary) 14%, var(--surface));
      stroke-width: 7;
    }

    .left {
      stroke: var(--primary);
      stroke-dasharray: 100;
      stroke-linecap: round;
    }

    .smooth {
      transition: stroke-dashoffset 1s linear;
    }

    /* On a wide screen the clock and its buttons share a line, so both stay in sight. */
    @media (width >= 64rem) {
      :host {
        display: flex;
        align-items: center;
        gap: 2rem;
      }

      .dial {
        width: 11.5rem;
        flex: none;
      }

      .dial + div {
        justify-content: start;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .ringing {
        animation: ring 0.5s ease-in-out infinite alternate;
      }
    }

    @keyframes ring {
      to {
        scale: 1.04;
      }
    }

    .time {
      font-size: clamp(2.25rem, 11vw, 2.75rem);
      font-weight: 700;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class StepTimer {
  readonly step = input.required<number>();
  readonly seconds = input.required<number>();
  /**
   * Gliding from one second to the next draws the ring again in every frame. In a longer timer each
   * second is a sliver of the ring, so it can jump and the phone rests in between.
   */
  protected readonly smoothBelow = 120;

  protected readonly timers = inject(CookTimers);
  protected readonly timer = computed(() =>
    this.timers.timers().find(({ step }) => step === this.step()),
  );
  protected readonly clock = computed(() => clockTime(this.timer()?.secondsLeft ?? 0));
  /** How much of the time is left, for the ring. It is full when the timer is done. */
  protected readonly share = computed(() => {
    const timer = this.timer();
    return !timer || timer.state === 'done'
      ? 100
      : Math.min(100, (timer.secondsLeft / this.seconds()) * 100);
  });
  protected readonly duration = computed(() => formatSeconds(this.seconds()));
}
