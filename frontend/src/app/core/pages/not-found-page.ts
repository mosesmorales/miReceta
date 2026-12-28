import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <h1 class="text-2xl font-bold">Aquí no hay ninguna receta</h1>
      <p>La dirección no existe o cambió de lugar.</p>
      <a class="inline-flex min-h-11 items-center underline" routerLink="/">Ir a mi alacena</a>
    </main>
  `,
})
export class NotFoundPage {}
