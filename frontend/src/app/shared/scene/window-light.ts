import { Component } from '@angular/core';

/**
 * Morning light that enters through a window and the shadow of a plant that moves with the breeze.
 * It fills its positioned parent. Decoration only: it goes below the content.
 */
@Component({
  selector: 'app-window-light',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 900 560" preserveAspectRatio="xMaxYMin slice">
      <defs>
        <g id="leaf-shadow">
          <path d="M0 0C-26 90-22 190 14 300" fill="none" stroke-width="5" />
          @for (leaf of leaves; track $index) {
            <path
              d="M0 0C24-30 66-34 96-6 66 18 26 22 0 0Z"
              stroke="none"
              [attr.transform]="leaf"
            />
          }
        </g>
      </defs>
      <g class="panes" transform="translate(330 -40) skewX(-26)">
        <path
          d="M210 0h150v170H210zM376 0h150v170H376zM210 186h150v170H210zM376 186h150v170H376zM210 372h150v170H210zM376 372h150v170H376z"
        />
      </g>
      <g class="leaves">
        <use class="branch" href="#leaf-shadow" transform="translate(640 -30) rotate(16)" />
        <use
          class="branch"
          href="#leaf-shadow"
          transform="translate(800 -60) rotate(30) scale(1.15)"
        />
      </g>
    </svg>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      overflow: clip;
      pointer-events: none;
      mask: linear-gradient(#000 45%, transparent);
    }

    svg {
      width: 100%;
      height: 100%;
    }

    .panes {
      fill: var(--glow);
      filter: blur(5px);
    }

    .leaves {
      fill: var(--shadow);
      stroke: var(--shadow);
      filter: blur(4px);
      opacity: 0.75;
      transform-origin: 80% 0;
    }

    @media (prefers-reduced-motion: no-preference) {
      .leaves {
        animation: breeze 9s ease-in-out infinite alternate;
      }

      .panes {
        animation: morning 1.6s var(--ease-soft) backwards;
      }
    }

    @keyframes breeze {
      from {
        rotate: -1.5deg;
      }
      to {
        rotate: 2.5deg;
        translate: -6px 4px;
      }
    }

    @keyframes morning {
      from {
        opacity: 0;
        translate: 40px -30px;
      }
    }

    @media print {
      :host {
        display: none;
      }
    }
  `,
})
export class WindowLight {
  protected readonly leaves = [
    'translate(-10 40) rotate(-20)',
    'translate(-14 62) rotate(200) scale(.9)',
    'translate(-19 108) rotate(-8) scale(1.1)',
    'translate(-20 134) rotate(190)',
    'translate(-17 184) rotate(8) scale(1.05)',
    'translate(-12 208) rotate(172) scale(.95)',
    'translate(0 254) rotate(28)',
    'translate(14 298) rotate(84) scale(.8)',
  ];
}
