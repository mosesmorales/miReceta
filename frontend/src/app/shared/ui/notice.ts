import { booleanAttribute, Component, input, output } from '@angular/core';

export type NoticeKind = 'info' | 'success' | 'error';

/** Short message taped to the page. Errors interrupt screen readers; the rest wait their turn. */
@Component({
  selector: 'app-notice',
  templateUrl: './notice.html',
  host: {
    class:
      'relative flex items-start gap-3 rounded-(--radius-card) border-(length:--line) bg-(image:--surface-raised) p-4 shadow-(--elevation-2) text-base text-text',
    '[class]': 'kind() === "error" ? "border-danger" : "border-decor"',
    '[attr.role]': 'kind() === "error" ? "alert" : "status"',
  },
  styles: `
    @media (prefers-reduced-motion: no-preference) {
      :host {
        animation: arrive 0.5s var(--ease-soft) backwards;
      }

      .mark path[pathLength] {
        stroke-dasharray: 1;
        animation: draw 0.5s 0.2s ease-out backwards;
      }
    }

    @keyframes arrive {
      from {
        opacity: 0;
        translate: 0 0.75rem;
        scale: 0.98;
      }
    }

    @keyframes draw {
      from {
        stroke-dashoffset: 1;
      }
    }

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
