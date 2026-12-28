import { Component, input, model } from '@angular/core';
import { Jar } from './jar';
import { THEMES, ThemeId } from './themes';

let nextId = 0;

/** Lets the person choose a theme. Each option is a jar dressed in its own theme and font. */
@Component({
  selector: 'app-theme-picker',
  imports: [Jar],
  template: `
    <fieldset>
      <legend class="mb-2 font-bold">{{ legend() }}</legend>
      <div
        class="grid grid-cols-[repeat(auto-fill,minmax(min(100%/2-0.375rem,9.25rem),1fr))] gap-3"
      >
        @for (theme of themes; track theme.id) {
          <label
            class="option relative cursor-pointer rounded-(--radius-card) px-1.5 pt-4 pb-3 sm:px-3"
            [attr.data-theme]="theme.id"
            [attr.data-font]="theme.font"
          >
            <input
              type="radio"
              class="sr-only"
              [name]="groupName"
              [value]="theme.id"
              [checked]="value() === theme.id"
              (change)="value.set(theme.id)"
            />
            <app-jar [name]="theme.name" />
            <svg viewBox="0 0 24 24" class="check absolute top-2 right-2 size-8" aria-hidden="true">
              <circle cx="12" cy="12" r="11" fill="var(--primary)" />
              <path
                d="m7 12.500 3.500 3.500L17 9"
                fill="none"
                stroke="var(--on-primary)"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </label>
        }
      </div>
    </fieldset>
  `,
  styles: `
    .option {
      border: 1px solid color-mix(in srgb, var(--border) 45%, transparent);
      background: var(--wall);
      box-shadow: var(--elevation-1);
      transition:
        translate 0.4s var(--ease-soft),
        box-shadow 0.3s;
    }

    .option:hover {
      translate: 0 -0.25rem;
      box-shadow: var(--elevation-2);
    }

    /* The card goes up under the pointer. Without this its lower edge would flicker. */
    .option:hover::after {
      content: '';
      position: absolute;
      inset: 100% 0 -0.5rem;
    }

    .option:has(:checked) {
      border-color: var(--primary);
      box-shadow:
        0 0 0 2px var(--primary),
        var(--elevation-2);
    }

    .option:has(:focus-visible) {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }

    .check {
      transition:
        scale 0.35s var(--ease),
        opacity 0.2s;
    }

    .option:not(:has(:checked)) .check {
      opacity: 0;
      scale: 0.3;
    }
  `,
})
export class ThemePicker {
  readonly value = model<ThemeId | null>(null);
  readonly legend = input('Tema');

  protected readonly themes = THEMES;
  /** Radios with the same name are one group, so two pickers on a page need different names. */
  protected readonly groupName = `theme-picker-${nextId++}`;
}
