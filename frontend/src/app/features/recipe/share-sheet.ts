import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { Button } from '../../shared/ui/button';
import { Control, Field } from '../../shared/ui/field';
import { Notice } from '../../shared/ui/notice';
import { Sheet } from '../../shared/ui/sheet';
import { errorText } from './error-text';

/** Turns the public link of a recipe on and off, and helps to send it. */
@Component({
  selector: 'app-share-sheet',
  imports: [Button, Control, Field, Notice, Sheet],
  template: `
    <app-sheet heading="Compartir receta" [(open)]="open">
      @if (link(); as link) {
        <p>Cualquiera con este enlace puede ver la receta, aunque no tenga cuenta.</p>
        <app-field label="Enlace" class="mt-4">
          <input
            appControl
            #address
            type="text"
            readonly
            [value]="link"
            (focus)="address.select()"
          />
        </app-field>
        <div class="mt-4 grid gap-3">
          <button appButton type="button" (click)="copy(address)">Copiar enlace</button>
          @if (canSend) {
            <button appButton type="button" variant="secondary" (click)="send(link)">
              Enviar a alguien
            </button>
          }
        </div>
        <p role="status" class="min-h-6 pt-2 text-center">{{ status() }}</p>
        <div class="mt-2 border-t-2 border-dotted border-decor pt-4">
          <p class="text-muted">
            Si lo apagas, este enlace deja de abrir para siempre. Después puedes crear otro.
          </p>
          <button
            appButton
            type="button"
            variant="ghost"
            class="-ml-6"
            [loading]="working()"
            (click)="turnOff()"
          >
            Apagar enlace
          </button>
        </div>
      } @else {
        <p>
          Crea un enlace para que otras personas vean esta receta sin tener cuenta. No se muestra tu
          nombre ni tu correo, y puedes apagarlo cuando quieras.
        </p>
        <button
          appButton
          type="button"
          class="mt-5 w-full"
          [loading]="working()"
          (click)="turnOn()"
        >
          Crear enlace
        </button>
      }
      @if (error()) {
        <app-notice kind="error" class="mt-5">{{ error() }}</app-notice>
      }
    </app-sheet>
  `,
})
export class ShareSheet {
  private readonly api = inject(ApiClient);
  private readonly window = inject(DOCUMENT).defaultView!;

  readonly recipeId = input.required<string>();
  readonly recipeTitle = input.required<string>();
  /** null while the link is off. */
  readonly token = input.required<string | null>();
  readonly tokenChange = output<string | null>();
  readonly open = model(false);

  protected readonly link = computed(() => {
    const token = this.token();
    return token && `${this.window.location.origin}/r/${token}`;
  });
  protected readonly canSend = 'share' in this.window.navigator;
  protected readonly working = signal(false);
  protected readonly status = signal('');
  protected readonly error = signal('');

  protected turnOn(): Promise<void> {
    return this.run(async (path) => {
      const { data } = await this.api.post('/recipes/{recipe}/share', { path });
      this.tokenChange.emit(data.share_token);
    });
  }

  protected turnOff(): Promise<void> {
    return this.run(async (path) => {
      await this.api.delete('/recipes/{recipe}/share', { path });
      this.tokenChange.emit(null);
    });
  }

  protected async copy(address: HTMLInputElement): Promise<void> {
    try {
      await this.window.navigator.clipboard.writeText(address.value);
      this.status.set('Enlace copiado');
    } catch {
      // Some browsers do not allow it: the link stays selected to copy it by hand.
      address.focus();
      address.select();
      this.status.set('Copia el enlace seleccionado');
    }
  }

  protected async send(url: string): Promise<void> {
    try {
      await this.window.navigator.share({ title: this.recipeTitle(), url });
    } catch {
      // Closing the menu of the phone also ends here, and there is nothing to say about it.
    }
  }

  private async run(action: (path: { recipe: string }) => Promise<void>): Promise<void> {
    this.working.set(true);
    this.error.set('');
    this.status.set('');
    try {
      await action({ recipe: this.recipeId() });
    } catch (error) {
      this.error.set(errorText(error));
    } finally {
      this.working.set(false);
    }
  }
}
