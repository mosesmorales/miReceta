import { Component, input } from '@angular/core';
import { APP_NAME } from '../../core/app-name';
import { InstallButton } from '../../core/install/install-button';
import { KitchenScene } from './kitchen-scene';

/**
 * Look shared by signing in and signing up. On a phone the form is a sheet that comes up over the
 * kitchen; on a desktop the kitchen takes its own half.
 */
@Component({
  selector: 'app-account-frame',
  imports: [InstallButton, KitchenScene],
  template: `
    <app-kitchen-scene class="scene" />
    <div class="panel">
      <div class="content">
        <p class="brand font-title">{{ appName }}</p>
        <h1 class="text-4xl leading-tight font-semibold lg:text-5xl">{{ heading() }}</h1>
        <p class="mt-2 mb-7 text-muted lg:text-lg">{{ text() }}</p>
        <ng-content />
        <app-install-button class="mt-4 block text-center" />
      </div>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      min-height: 100dvh;
      flex-direction: column;
      background: var(--surface);
    }

    .scene {
      height: 15.5rem;
      flex: none;
    }

    .panel {
      position: relative;
      z-index: 1;
      display: grid;
      flex: 1;
      margin-top: -1.75rem;
      padding: 1.75rem 1.25rem 2.5rem;
      border-radius: var(--radius-sheet) var(--radius-sheet) 0 0;
      background: var(--surface-raised);
      box-shadow: 0 -10px 30px -8px var(--shadow);
    }

    .content {
      width: 100%;
      max-width: 26rem;
      margin-inline: auto;
    }

    .brand {
      margin-bottom: 1rem;
      color: var(--primary);
      font-size: 1.375rem;
      font-weight: 700;
    }

    @media (width >= 64rem) {
      :host {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(27rem, 1fr);
      }

      .scene {
        height: auto;
      }

      .panel {
        margin: 0;
        padding: 3rem;
        align-items: center;
        border-radius: 0;
        box-shadow: -20px 0 50px -16px var(--shadow);
      }

      .brand {
        margin-bottom: 3rem;
        font-size: 1.75rem;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .content {
        animation: panel-in 0.7s var(--ease-soft) backwards;
      }
    }

    @keyframes panel-in {
      from {
        opacity: 0;
        translate: 0 1.25rem;
      }
    }
  `,
})
export class AccountFrame {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  protected readonly appName = APP_NAME;
}
