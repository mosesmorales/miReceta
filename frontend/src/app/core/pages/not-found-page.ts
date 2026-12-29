import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WallCard } from '../../shared/scene/wall-card';
import { Sticker } from '../../shared/ui/sticker';
import { ButtonLink } from '../../shared/ui/button';

@Component({
  selector: 'app-not-found-page',
  imports: [ButtonLink, RouterLink, Sticker, WallCard],
  template: `
    <main>
      <app-wall-card>
        <div class="grid justify-items-center gap-4 text-center">
          <app-sticker [kind]="2" class="size-28!" />
          <h1 class="text-3xl leading-tight font-semibold">Aquí no hay ninguna receta</h1>
          <p>La dirección no existe o cambió de lugar.</p>
          <a appButton routerLink="/">Ir a mi alacena</a>
        </div></app-wall-card
      >
    </main>
  `,
})
export class NotFoundPage {}
