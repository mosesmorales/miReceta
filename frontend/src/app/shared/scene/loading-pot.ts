import { Component, input } from '@angular/core';

/** A pot that simmers while something loads, and says what. */
@Component({
  selector: 'app-loading-pot',
  template: `
    <svg viewBox="0 0 120 110" aria-hidden="true">
      <path class="steam" d="M44 34c-8-8 6-12-1-22M61 32c-8-8 6-12-1-22M78 34c-8-8 6-12-1-22" />
      <g class="lid">
        <path d="M30 52a30 13 0 0 1 60 0z" />
        <circle cx="60" cy="36" r="4.500" />
      </g>
      <path
        class="pot"
        d="M26 55h68v28c0 10-6 15-15 15H41c-9 0-15-5-15-15zM26 63H14v8h12M94 63h12v8H94"
      />
    </svg>
    <p role="status">{{ text() }}</p>
  `,
  styles: `
    :host {
      display: grid;
      min-height: 70dvh;
      align-content: center;
      justify-items: center;
      gap: 0.75rem;
      padding: 1.5rem;
      font-size: 1.125rem;
      text-align: center;
    }

    svg {
      width: 7.5rem;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .steam {
      fill: none;
      stroke: var(--text-muted);
      stroke-width: 3;
      stroke-dasharray: 26;
    }

    .lid,
    .pot {
      fill: var(--primary);
      stroke: var(--primary);
      stroke-width: 3;
    }

    @media (prefers-reduced-motion: no-preference) {
      .steam {
        animation: steam 1.8s linear infinite;
      }

      .lid {
        transform-origin: 90px 52px;
        animation: simmer 0.9s ease-in-out infinite alternate;
      }

      /* A quick answer should not flash the pot. */
      :host {
        animation: appear 0.3s 0.25s backwards;
      }
    }

    @keyframes steam {
      from {
        opacity: 0;
        stroke-dashoffset: -26;
      }
      40% {
        opacity: 0.8;
      }
      to {
        opacity: 0;
        stroke-dashoffset: 26;
      }
    }

    @keyframes simmer {
      60% {
        rotate: 0deg;
      }
      to {
        rotate: 5deg;
      }
    }

    @keyframes appear {
      from {
        opacity: 0;
      }
    }
  `,
})
export class LoadingPot {
  readonly text = input.required<string>();
}
