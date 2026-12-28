import { Component, input } from '@angular/core';
import { Sticker } from './sticker';

/** What a screen shows when there is nothing yet. Put the action to take inside it. */
@Component({
  selector: 'app-empty-state',
  imports: [Sticker],
  host: { class: 'flex flex-col items-center px-4 py-8 text-center' },
  template: `
    <div class="relative mb-5 w-56" aria-hidden="true">
      <svg viewBox="0 0 224 150" class="w-full">
        <g
          fill="var(--surface)"
          stroke="var(--border)"
          style="stroke-width: calc(var(--line) * 1.5)"
        >
          <path
            d="M76 46h72c14 8 18 18 18 32v36c0 10-6 16-16 16H74c-10 0-16-6-16-16V78c0-14 4-24 18-32Z"
          />
          <rect x="72" y="30" width="80" height="16" rx="7" />
        </g>
        <path
          d="M72 74c1-8 4-13 9-17"
          fill="none"
          stroke="var(--decor)"
          stroke-width="6"
          stroke-linecap="round"
        />
        <rect x="8" y="131" width="208" height="12" rx="4" fill="var(--decor)" />
      </svg>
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
})
export class EmptyState {
  readonly heading = input.required<string>();
  readonly text = input('');
}
