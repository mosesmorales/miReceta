import { Component, inject } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { APP_NAME } from '../app-name';
import { NAV_ITEMS } from '../navigation/nav-items';
import { Session } from '../session/session';

/** Frame of the signed-in pages: the navigation and the page's `<main>`. */
@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly session = inject(Session);
  protected readonly appName = APP_NAME;
  protected readonly items = NAV_ITEMS;
  /** Filters live in the query, and the pantry stays marked while they change. */
  protected readonly activeOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  protected skipToContent(event: Event, content: HTMLElement): void {
    // A plain #anchor would navigate to the <base href> instead of staying on the page.
    event.preventDefault();
    content.focus();
  }
}
