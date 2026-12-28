import { Component } from '@angular/core';
import { WindowLight } from '../../shared/scene/window-light';
import { Jar } from '../../shared/ui/jar';
import { Shelf } from '../../shared/ui/shelf';

/** The kitchen behind signing in: tiles, utensils on their rail and a shelf with jars. */
@Component({
  selector: 'app-kitchen-scene',
  imports: [Jar, Shelf, WindowLight],
  host: { 'aria-hidden': 'true' },
  template: `
    <app-window-light />
    <svg class="rail" viewBox="0 0 640 230">
      <defs>
        <linearGradient id="copper" x2="1" y2="1">
          <stop stop-color="#e6b18a" />
          <stop offset="0.4" stop-color="#c17f55" />
          <stop offset="1" stop-color="#8e5232" />
        </linearGradient>
        <linearGradient id="steel" x2="1">
          <stop stop-color="#f3f2ee" />
          <stop offset="0.5" stop-color="#b9b8ae" />
          <stop offset="1" stop-color="#8f8e83" />
        </linearGradient>
        <linearGradient id="wood" x2="1">
          <stop stop-color="#d9b586" />
          <stop offset="1" stop-color="#a87a4a" />
        </linearGradient>
        <linearGradient id="brass" x2="0" y2="1">
          <stop stop-color="#ecd3a0" />
          <stop offset="0.5" stop-color="#b9905a" />
          <stop offset="1" stop-color="#856236" />
        </linearGradient>
      </defs>

      <g class="hung" style="transform-origin: 92px 22px">
        <path class="hook" d="M92 20v14" />
        <path d="M87 34h10l-1.500 62h-7z" fill="url(#copper)" />
        <circle cx="92" cy="148" r="54" fill="url(#copper)" />
        <circle cx="92" cy="148" r="43" fill="#7d4528" opacity="0.45" />
        <path
          d="M58 132a40 40 0 0 1 34-27"
          fill="none"
          stroke="#ffe5cc"
          stroke-width="5"
          stroke-linecap="round"
          opacity="0.6"
        />
      </g>
      <g class="hung" style="transform-origin: 208px 22px; animation-delay: -2s">
        <path class="hook" d="M208 20v14" />
        <rect x="203" y="34" width="10" height="66" rx="5" fill="url(#wood)" />
        <path
          d="M208 98c-30 22-32 78 0 98 32-20 30-76 0-98Zm0 0c-14 26-14 72 0 98 14-26 14-72 0-98Zm0 0v98"
          fill="none"
          stroke="url(#steel)"
          stroke-width="4"
        />
      </g>
      <g class="hung" style="transform-origin: 300px 22px; animation-delay: -4s">
        <path class="hook" d="M300 20v14" />
        <rect x="295.500" y="34" width="9" height="104" rx="4.500" fill="url(#wood)" />
        <ellipse cx="300" cy="166" rx="21" ry="32" fill="url(#wood)" />
        <ellipse cx="300" cy="164" rx="13" ry="22" fill="#8a6238" opacity="0.35" />
      </g>
      <g class="hung" style="transform-origin: 402px 22px; animation-delay: -1s">
        <path class="hook" d="M402 20v14" />
        <path
          class="stem"
          d="M402 34v52M402 60c-18 30-28 60-32 98M402 60c-6 36-10 70-8 112M402 60c8 36 14 70 14 110M402 60c18 30 30 58 36 92"
        />
        @for (leaf of herbs; track $index) {
          <path
            class="herb"
            d="M0 0C5-9 17-11 27-3 18 6 7 7 0 0Z"
            [attr.transform]="leaf"
            [style.opacity]="$index % 2 ? 0.75 : 1"
          />
        }
        <path d="M394 62h16v9h-16z" fill="url(#wood)" />
      </g>
      <g class="hung" style="transform-origin: 536px 22px; animation-delay: -3s">
        <path class="hook" d="M536 20v14" />
        <path d="M531.500 34h9l-1 58h-7z" fill="url(#copper)" />
        <path d="M488 92h96v62c0 16-8 24-24 24h-48c-16 0-24-8-24-24z" fill="url(#copper)" />
        <rect x="482" y="88" width="108" height="10" rx="5" fill="#e6b18a" />
        <path
          d="M502 108v42"
          stroke="#ffe5cc"
          stroke-width="6"
          stroke-linecap="round"
          opacity="0.55"
        />
      </g>

      <rect x="8" y="13" width="624" height="9" rx="4.500" fill="url(#brass)" />
      <circle cx="8" cy="17.500" r="9" fill="url(#brass)" />
      <circle cx="632" cy="17.500" r="9" fill="url(#brass)" />
    </svg>

    <app-shelf class="shelf">
      @for (name of jars; track name) {
        <app-jar [name]="name" />
      }
    </app-shelf>
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      align-content: end;
      overflow: clip;
      background: var(--wall);
      container-type: inline-size;
    }

    .rail {
      position: relative;
      display: none;
      width: min(40rem, 84%);
      margin: 0 auto 2.5rem;
      overflow: visible;
      filter: drop-shadow(10px 14px 8px var(--shadow));
    }

    .hook {
      fill: none;
      stroke: #856236;
      stroke-width: 3;
    }

    .stem {
      fill: none;
      stroke: var(--primary);
      stroke-width: 2.5;
      stroke-linecap: round;
    }

    .herb {
      fill: var(--primary);
    }

    .shelf {
      --label-size: clamp(0.75rem, 2.6cqi, 1.0625rem);

      position: relative;
      grid-template-columns: repeat(4, 1fr);
      width: min(46rem, 100%);
      margin: 0 auto 2.75rem;
      overflow: visible;
    }

    /* On a phone, fewer jars with labels that fit. */
    @media (width < 40rem) {
      .shelf {
        grid-template-columns: repeat(3, 1fr);
      }

      .shelf > :last-child {
        display: none;
      }
    }

    @media (width >= 64rem) {
      .rail {
        display: block;
      }

      .shelf {
        margin-bottom: 3rem;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .hung {
        animation: hang 6s ease-in-out infinite alternate;
      }
    }

    @keyframes hang {
      from {
        rotate: -1.2deg;
      }
      to {
        rotate: 1.2deg;
      }
    }
  `,
})
export class KitchenScene {
  protected readonly jars = ['Garbanzo', 'Aceituna', 'Toronjas', 'Oliva'];
  protected readonly herbs = [
    'translate(388 88) rotate(200)',
    'translate(396 94) rotate(120)',
    'translate(410 88) rotate(-20)',
    'translate(378 116) rotate(190)',
    'translate(382 118) rotate(80)',
    'translate(396 122) rotate(170)',
    'translate(396 128) rotate(30)',
    'translate(412 116) rotate(20)',
    'translate(426 108) rotate(-10)',
    'translate(426 112) rotate(70)',
    'translate(372 146) rotate(170)',
    'translate(374 148) rotate(60)',
    'translate(394 154) rotate(150)',
    'translate(394 160) rotate(40)',
    'translate(415 146) rotate(140)',
    'translate(416 150) rotate(10)',
    'translate(434 138) rotate(0)',
    'translate(434 140) rotate(80)',
    'translate(370 158) rotate(110)',
    'translate(394 172) rotate(95)',
    'translate(416 170) rotate(90)',
    'translate(438 152) rotate(60)',
  ];
}
