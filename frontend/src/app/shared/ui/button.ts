import { booleanAttribute, computed, Directive, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const BASE =
  'relative inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center gap-2 rounded-(--radius-button) px-6 py-2 ' +
  'font-body text-base font-(--button-weight) no-underline transition duration-200 select-none ' +
  'active:translate-y-0.5 disabled:cursor-not-allowed disabled:active:translate-y-0';

// The dashed line imitates the stitching of a cloth patch. A theme can leave it out.
const STITCHES =
  'after:pointer-events-none after:absolute after:inset-1 after:rounded-(--radius-button) after:border-2 after:[border-style:var(--stitches)] after:opacity-50';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: `bg-primary text-on-primary hover:brightness-95 ${STITCHES} after:border-on-primary`,
  secondary: 'border-(length:--line) border-border bg-surface text-text hover:border-primary',
  ghost:
    'text-text underline decoration-(length:--line) underline-offset-4 hover:decoration-primary',
  danger: `bg-danger text-on-danger hover:brightness-95 ${STITCHES} after:border-on-danger`,
};

const SPINNER =
  'before:size-5 before:animate-spin before:rounded-full before:border-3 before:border-current before:border-t-transparent';

/** Look and loading state for a native button: `<button appButton variant="secondary">`. */
@Directive({
  selector: 'button[appButton]',
  host: {
    '[class]': 'classes()',
    '[attr.disabled]': 'disabled() || loading() ? "" : null',
    '[attr.aria-busy]': 'loading() || null',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () => `${BASE} ${VARIANTS[this.variant()]} ${this.loading() ? SPINNER : 'disabled:opacity-60'}`,
  );
}

/** The same look for a link. A link has no loading or disabled state: leave it out instead. */
@Directive({
  selector: 'a[appButton]',
  host: { '[class]': 'classes()' },
})
export class ButtonLink {
  readonly variant = input<ButtonVariant>('primary');

  protected readonly classes = computed(() => `${BASE} ${VARIANTS[this.variant()]}`);
}
