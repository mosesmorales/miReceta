import { Component, input } from '@angular/core';
import { Sticker } from './sticker';

/** What a screen shows when there is nothing yet. Put the action to take inside it. */
@Component({
  selector: 'app-empty-state',
  imports: [Sticker],
  host: { class: 'flex flex-col items-center px-4 py-8 text-center' },
  template: `
    <div class="relative mb-5 w-56" aria-hidden="true">
      <svg viewBox="0 0 224 150" class="w-full overflow-visible">
        <defs>
          <linearGradient id="empty-glass">
            <stop stop-color="var(--border)" stop-opacity=".45" />
            <stop offset=".12" stop-color="var(--surface)" stop-opacity=".9" />
            <stop offset=".8" stop-color="var(--surface)" stop-opacity=".7" />
            <stop offset="1" stop-color="var(--border)" stop-opacity=".5" />
          </linearGradient>
        </defs>
        <ellipse cx="112" cy="131" rx="62" ry="5" fill="var(--shadow)" />
        <g stroke="var(--border)" fill="url(#empty-glass)">
          <path
            d="M76 36h72c14 8 20 18 20 32v46c0 10-6 16-16 16H72c-10 0-16-6-16-16V68c0-14 6-24 20-32Z"
          />
          <rect x="72" y="22" width="80" height="14" rx="5" />
        </g>
        <path
          d="M66 72v40"
          fill="none"
          stroke="#fff"
          stroke-opacity=".7"
          stroke-width="5"
          stroke-linecap="round"
        />
      </svg>
      <div class="board"></div>
      <app-sticker class="absolute top-[34%] left-1/2 size-20! -translate-x-1/2" />
      <app-sticker
        [kind]="2"
        class="absolute top-[50%] left-1 size-14! rotate-[calc(var(--tilt)*-12deg)]"
      />
      <app-sticker
        [kind]="3"
        class="absolute top-[50%] right-1 size-14! rotate-[calc(var(--tilt)*12deg)]"
      />
    </div>
    <h2 class="text-2xl leading-tight font-semibold">{{ heading() }}</h2>
    @if (text()) {
      <p class="mt-2 max-w-prose text-muted">{{ text() }}</p>
    }
    <div class="mt-5 empty:hidden"><ng-content /></div>
  `,
  styles: `
    .board {
      height: var(--shelf-height);
      margin: -1.5rem -1.5rem 0;
      border-radius: 0.1875rem;
      background: var(--shelf);
      box-shadow: var(--elevation-2);
    }

    svg {
      position: relative;
      z-index: 1;
    }

    app-sticker {
      z-index: 1;
    }
  `,
})
export class EmptyState {
  readonly heading = input.required<string>();
  readonly text = input('');
}
