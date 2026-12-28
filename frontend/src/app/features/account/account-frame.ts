import { Component, input } from '@angular/core';
import { APP_NAME } from '../../core/app-name';
import { Sticker } from '../../shared/ui/sticker';

/** Look shared by signing in and signing up: the cloth, the label with the name and the form. */
@Component({
  selector: 'app-account-frame',
  imports: [Sticker],
  host: { class: 'block pb-12' },
  template: `
    <div class="cloth px-4 pt-8 pb-14">
      <div class="relative mx-auto w-fit rounded-3xl bg-(--label) px-10 py-4 text-center">
        <app-sticker class="absolute -top-5 -left-7 -rotate-12" />
        <app-sticker [kind]="2" class="absolute -right-6 -bottom-6 rotate-12" />
        <p class="font-title text-4xl leading-tight font-semibold">{{ appName }}</p>
      </div>
    </div>
    <div class="mx-auto max-w-md px-4 pt-6">
      <h1 class="text-3xl leading-tight font-semibold">{{ heading() }}</h1>
      <p class="mt-1 mb-6 text-muted">{{ text() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    /* A tablecloth with a scalloped edge. */
    .cloth {
      background: var(--cloth);
      mask:
        linear-gradient(#000 0 0) 0 0 / 100% calc(100% - 1rem) no-repeat,
        radial-gradient(circle at 50% 0, #000 0.9rem, transparent 0.95rem) 50% 100% / 1.9rem 1.05rem
          round no-repeat;
    }
  `,
})
export class AccountFrame {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  protected readonly appName = APP_NAME;
}
