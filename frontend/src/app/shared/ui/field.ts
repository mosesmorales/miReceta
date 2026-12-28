import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';

let nextId = 0;

/**
 * Look and accessibility of a native input, textarea or select. Inside `<app-field>` it connects
 * itself to the label, the hint and the error.
 */
@Directive({
  selector: 'input[appControl], textarea[appControl], select[appControl]',
  host: {
    class:
      'block min-h-12 w-full rounded-(--radius-field) border-(length:--line) bg-surface px-4 py-2.5 font-body text-base text-text transition-colors duration-200 ' +
      'placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-60',
    '[class]':
      '(field?.error() ? "border-danger" : "border-border") + (isSelect ? " appearance-none pr-12" : "")',
    '[attr.id]': 'field?.controlId',
    '[attr.aria-describedby]': 'field?.describedBy()',
    '[attr.aria-invalid]': 'field?.error() ? true : null',
  },
})
export class Control {
  protected readonly field = inject(Field, { optional: true });
  readonly isSelect =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'SELECT';
}

/** Label, hint and error around one `appControl`. */
@Component({
  selector: 'app-field',
  host: { class: 'block' },
  template: `
    <label [attr.for]="controlId" class="mb-1.5 block font-bold">
      {{ label() }}
      @if (optional()) {
        <span class="font-normal text-muted">(opcional)</span>
      }
    </label>
    <div class="relative">
      <ng-content />
      @if (control()?.isSelect) {
        <svg
          viewBox="0 0 24 24"
          class="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 fill-none stroke-primary stroke-(length:--icon-stroke)"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m5 9 7 7 7-7" />
        </svg>
      }
    </div>
    @if (hint()) {
      <p [id]="hintId" class="mt-1.5 text-muted">{{ hint() }}</p>
    }
    <div [id]="errorId" aria-live="polite">
      @if (error()) {
        <p class="mt-1.5 flex gap-2 font-bold text-danger">
          <svg viewBox="0 0 24 24" class="mt-0.5 size-5 shrink-0" aria-hidden="true">
            <circle cx="12" cy="12" r="11" fill="currentColor" />
            <path
              d="M12 6v7m0 4v.1"
              fill="none"
              stroke="var(--on-danger)"
              stroke-width="3"
              stroke-linecap="round"
            />
          </svg>
          {{ error() }}
        </p>
      }
    </div>
  `,
})
export class Field {
  readonly label = input.required<string>();
  readonly hint = input('');
  readonly error = input('');
  readonly optional = input(false, { transform: booleanAttribute });

  protected readonly control = contentChild(Control);

  readonly controlId = `field-${nextId++}`;
  protected readonly hintId = `${this.controlId}-hint`;
  protected readonly errorId = `${this.controlId}-error`;
  readonly describedBy = computed(
    () =>
      [this.hint() && this.hintId, this.error() && this.errorId].filter(Boolean).join(' ') || null,
  );
}
