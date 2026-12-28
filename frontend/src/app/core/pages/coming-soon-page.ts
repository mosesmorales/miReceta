import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AsyncPipe } from '@angular/common';

/** Holds the address of a screen that is not built yet. Each feature replaces it with its page. */
@Component({
  selector: 'app-coming-soon-page',
  imports: [AsyncPipe],
  template: `
    <div class="mx-auto flex max-w-md flex-col gap-2 p-6">
      <h1 class="text-2xl font-bold">{{ title | async }}</h1>
      <p>Todavía estamos preparando esta pantalla.</p>
    </div>
  `,
})
export class ComingSoonPage {
  protected readonly title = inject(ActivatedRoute).title;
}
