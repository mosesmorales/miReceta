import { booleanAttribute, Component, input, output } from '@angular/core';

export type NoticeKind = 'info' | 'success' | 'error';

/** Short message taped to the page. Errors interrupt screen readers; the rest wait their turn. */
@Component({
  selector: 'app-notice',
  templateUrl: './notice.html',
  host: {
    class:
      'relative flex items-start gap-3 rounded-(--radius-card) border-(length:--line) bg-surface p-4 pt-5 text-base text-text',
    '[class]': 'kind() === "error" ? "border-danger" : "border-decor"',
    '[attr.role]': 'kind() === "error" ? "alert" : "status"',
  },
  styles: `
    .tape {
      display: var(--tape);
      background: var(--cloth);
      box-shadow: 0 1px 2px var(--shadow);
    }
  `,
})
export class Notice {
  readonly kind = input<NoticeKind>('info');
  readonly dismissible = input(false, { transform: booleanAttribute });
  readonly dismissed = output();
}
