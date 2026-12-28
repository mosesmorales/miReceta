import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../session/session';
import { WallCard } from '../../shared/scene/wall-card';
import { Sticker } from '../../shared/ui/sticker';
import { Button } from '../../shared/ui/button';
import { safeReturnUrl } from '../navigation/return-url';

/** Shown in place of a page when the session could not be checked. The address stays the same. */
@Component({
  selector: 'app-connection-error-page',
  imports: [Button, Sticker, WallCard],
  template: `
    <main>
      <app-wall-card>
        <div class="grid justify-items-center gap-4 text-center">
          <app-sticker [kind]="2" class="size-28!" />
          <h1 class="text-3xl leading-tight font-semibold">No pudimos abrir tu alacena</h1>
          <p role="alert">{{ message }}</p>
          <button type="button" appButton [loading]="retrying()" (click)="retry()">
            {{ retrying() ? 'Intentando…' : 'Intentar otra vez' }}
          </button>
        </div></app-wall-card
      >
    </main>
  `,
})
export class ConnectionErrorPage {
  private readonly router = inject(Router);
  private readonly target = safeReturnUrl(
    this.router.currentNavigation()?.extras.state?.['target'],
  );

  protected readonly message = inject(Session).error()?.message;
  protected readonly retrying = signal(false);

  protected async retry(): Promise<void> {
    this.retrying.set(true);
    // A failed retry lands here again without creating a new page, so the button must come back.
    await this.router.navigateByUrl(this.target, { onSameUrlNavigation: 'reload' });
    this.retrying.set(false);
  }
}
