import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Frame of the pages without navigation: signing in, cooking and shared recipes. */
@Component({
  selector: 'app-plain-layout',
  imports: [RouterOutlet],
  template: `
    <main class="min-h-dvh outline-none">
      <router-outlet />
    </main>
  `,
})
export class PlainLayout {}
