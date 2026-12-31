import { Component, input, signal } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { Control, Field } from '../../shared/ui/field';

/** Password with a button to see what was typed, which is hard to check on a phone. */
@Component({
  selector: 'app-password-field',
  imports: [Control, Field, FormField],
  host: { class: 'block' },
  template: `
    <app-field [label]="label()" [hint]="hint()" [error]="error()">
      <svg fieldIcon viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2" />
      </svg>
      <input
        appControl
        class="pr-14"
        autocapitalize="none"
        spellcheck="false"
        [type]="visible() ? 'text' : 'password'"
        [autocomplete]="autocomplete()"
        [formField]="field()"
      />
      <button
        type="button"
        class="absolute inset-y-0 right-1 my-auto grid size-11 cursor-pointer place-items-center rounded-full text-primary"
        [attr.aria-label]="'Mostrar ' + label().toLowerCase()"
        [attr.aria-pressed]="visible()"
        (click)="visible.set(!visible())"
      >
        <svg
          viewBox="0 0 24 24"
          class="size-6 fill-none stroke-current stroke-2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            d="M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7Z"
          />
          <circle cx="12" cy="12" r="3" />
          @if (visible()) {
            <path d="M4 4l16 16" />
          }
        </svg>
      </button>
    </app-field>
  `,
})
export class PasswordField {
  readonly field = input.required<FieldTree<string>>();
  readonly autocomplete = input.required<'current-password' | 'new-password'>();
  readonly label = input('Contraseña');
  readonly hint = input('');
  readonly error = input('');

  protected readonly visible = signal(false);
}
