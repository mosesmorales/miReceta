import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { apiResource } from '../../core/api/api-client';
import { ApiError } from '../../core/api/api-error';
import { APP_NAME } from '../../core/app-name';
import { LoadingPot } from '../../shared/scene/loading-pot';
import { WallCard } from '../../shared/scene/wall-card';
import { Button, ButtonLink } from '../../shared/ui/button';
import { EmptyState } from '../../shared/ui/empty-state';
import { RecipeIcon } from './recipe-icon';
import { RecipeView } from './recipe-view';

/** A recipe that someone shared, at /r/:token. It opens without a session. */
@Component({
  selector: 'app-shared-recipe-page',
  imports: [
    Button,
    ButtonLink,
    EmptyState,
    LoadingPot,
    RecipeIcon,
    RecipeView,
    RouterLink,
    WallCard,
  ],
  template: `
    @if (recipe(); as recipe) {
      <app-recipe-view [recipe]="recipe">
        <button
          appButton
          type="button"
          variant="secondary"
          class="screen-only mt-5"
          (click)="print()"
        >
          <app-recipe-icon name="print" /> Imprimir
        </button>
      </app-recipe-view>
      <footer class="screen-only px-4 pt-2 pb-10 text-center">
        <p>Esta receta se guardó en {{ appName }}.</p>
        <a appButton variant="ghost" routerLink="/">Hacer mi propio recetario</a>
      </footer>
    } @else if (loadError(); as error) {
      <h1 class="sr-only">Receta compartida</h1>
      <app-wall-card>
        @if (error.status === 404) {
          <app-empty-state
            heading="Este enlace ya no abre"
            text="Quizá lo apagaron o la dirección está incompleta. Pide uno nuevo a quien te lo mandó."
          />
        } @else {
          <app-empty-state heading="No pudimos abrir la receta" [text]="error.message">
            <button appButton type="button" (click)="resource.reload()">Intentar otra vez</button>
          </app-empty-state>
        }
      </app-wall-card>
    } @else {
      <h1 class="sr-only">Receta compartida</h1>
      <app-loading-pot text="Abriendo la receta…" />
    }
  `,
  styleUrl: './recipe-frame.css',
  host: {
    class: 'recipe-page block min-h-dvh text-text',
    '[attr.data-theme]': 'recipe()?.theme_id',
    '[attr.data-font]': 'recipe()?.font_id',
  },
})
export class SharedRecipePage {
  /** From the address. */
  readonly token = input.required<string>();

  protected readonly appName = APP_NAME;
  private readonly window = inject(DOCUMENT).defaultView!;

  protected readonly resource = apiResource('/shared/{token}', () => ({
    path: { token: this.token() },
  }));
  protected readonly recipe = computed(() =>
    this.resource.hasValue() ? this.resource.value().data : undefined,
  );
  protected readonly loadError = computed(() => this.resource.error() as ApiError | undefined);

  constructor() {
    const title = inject(Title);
    effect(() => {
      const recipe = this.recipe();
      if (recipe) {
        title.setTitle(`${recipe.title || 'Receta sin título'} · ${APP_NAME}`);
      }
    });
  }

  protected print(): void {
    this.window.print();
  }
}
