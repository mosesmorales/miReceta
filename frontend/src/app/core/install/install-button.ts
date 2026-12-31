import { Component, inject, signal } from '@angular/core';
import { Button } from '../../shared/ui/button';
import { Sheet } from '../../shared/ui/sheet';
import { InstallApp } from './install-app';

/** "Descargar app": opens the dialog of the browser, or shows the steps where there is none. */
@Component({
  selector: 'app-install-button',
  imports: [Button, Sheet],
  template: `
    @if (app.available()) {
      <button appButton type="button" variant="secondary" (click)="install()">
        <svg viewBox="0 0 24 24" class="icon" aria-hidden="true">
          <path d="M12 4v11M7 10.500l5 5 5-5M5 20h14" />
        </svg>
        Descargar app
      </button>
    }
    <app-sheet heading="Descargar app" [(open)]="showingSteps">
      <ol class="steps">
        @if (app.platform === 'ios') {
          <li>
            <span>
              Toca <b>Compartir</b>
              <svg viewBox="0 0 24 24" class="icon" aria-hidden="true">
                <path d="M12 15V3M8 7l4-4 4 4M8 11H5v10h14V11h-3" />
              </svg>
              en tu navegador. Si no lo ves, toca primero los tres puntos.
            </span>
          </li>
          <li>
            <span>Baja y elige <b>Agregar a Inicio</b>.</span>
          </li>
          <li>
            <span
              >Deja encendido <b>Abrir como app web</b>, si aparece, y toca <b>Agregar</b>.</span
            >
          </li>
        } @else {
          <li><span>Abre el menú de Chrome: los tres puntos de arriba a la derecha.</span></li>
          <li>
            <span>Elige <b>Agregar a la pantalla principal</b>.</span>
          </li>
          <li>
            <span>Toca <b>Instalar</b>.</span>
          </li>
        }
      </ol>
      <p class="mt-5 text-muted">
        @if (app.platform === 'ios') {
          ¿No aparece la opción? Abre esta página en Safari. La primera vez, la app te pedirá entrar
          con tu cuenta.
        } @else {
          ¿No aparece la opción? Abre esta página en Chrome. Si ya la instalaste, búscala entre tus
          apps.
        }
      </p>
    </app-sheet>
  `,
  styles: `
    .icon {
      display: inline-block;
      width: 1.375rem;
      height: 1.375rem;
      flex: none;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      vertical-align: -0.25rem;
    }

    .steps {
      display: grid;
      gap: 1rem;
      counter-reset: step;
      text-align: start;
    }

    .steps li {
      display: flex;
      gap: 0.75rem;
      counter-increment: step;
    }

    .steps li::before {
      content: counter(step);
      display: grid;
      width: 2rem;
      height: 2rem;
      flex: none;
      place-items: center;
      border-radius: 999px;
      background: var(--primary);
      color: var(--on-primary);
      font-weight: 700;
    }

    b + .icon {
      margin-inline: 0.25rem;
    }

    .steps span {
      padding-top: 0.125rem;
    }

    p {
      text-align: start;
    }
  `,
})
export class InstallButton {
  protected readonly app = inject(InstallApp);
  protected readonly showingSteps = signal(false);

  protected async install(): Promise<void> {
    if (!(await this.app.prompt())) {
      this.showingSteps.set(true);
    }
  }
}
