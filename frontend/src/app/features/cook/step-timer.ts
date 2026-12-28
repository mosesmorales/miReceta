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
      <p
        role="timer"
        class="time"
        [class.text-muted]="timer.state === 'paused'"
        [attr.aria-label]="'Temporizador del paso ' + step()"
      >
        {{ timer.state === 'done' ? '¡Tiempo!' : clock() }}
      </p>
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
      gap: 0.75rem;
    }

    button {
      min-height: 3.5rem;
      font-size: 1.375rem;
    }

    path {
      stroke-width: var(--icon-stroke, 2.25);
    }

    .time {
      font-size: 3.5rem;
      font-weight: 700;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class StepTimer {
  readonly step = input.required<number>();
  readonly seconds = input.required<number>();

  protected readonly timers = inject(CookTimers);
  protected readonly timer = computed(() =>
    this.timers.timers().find(({ step }) => step === this.step()),
  );
  protected readonly clock = computed(() => clockTime(this.timer()?.secondsLeft ?? 0));
  protected readonly duration = computed(() => formatSeconds(this.seconds()));
}
