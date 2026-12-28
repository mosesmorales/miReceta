import { Component } from '@angular/core';
import { WindowLight } from './window-light';

/** A card on the kitchen wall, for a page that only has a message. */
@Component({
  selector: 'app-wall-card',
  imports: [WindowLight],
  template: `
    <app-window-light />
    <div class="panel relative w-full max-w-lg"><ng-content /></div>
  `,
  host: { class: 'relative grid min-h-dvh place-items-center px-4 py-10' },
  styles: `
    :host {
      background: var(--wall);
    }

    @media (prefers-reduced-motion: no-preference) {
      .panel {
        animation: wall-card-in 0.7s var(--ease-soft) backwards;
      }
    }

    @keyframes wall-card-in {
      from {
        opacity: 0;
        translate: 0 1.25rem;
      }
    }
  `,
})
export class WallCard {}
