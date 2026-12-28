import { booleanAttribute, computed, Directive, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

// The styles are in styles/controls.css.
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'button button-solid button-primary',
  secondary: 'button button-secondary',
  ghost: 'button button-ghost',
  danger: 'button button-solid button-danger',
};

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

  protected readonly classes = computed(() => VARIANTS[this.variant()]);
}

/** The same look for a link. A link has no loading or disabled state: leave it out instead. */
@Directive({
  selector: 'a[appButton]',
  host: { '[class]': 'classes()' },
})
export class ButtonLink {
  readonly variant = input<ButtonVariant>('primary');

  protected readonly classes = computed(() => VARIANTS[this.variant()]);
}
