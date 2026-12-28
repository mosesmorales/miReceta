import { Signal, WritableSignal, computed, linkedSignal } from '@angular/core';
import { FieldTree, SchemaFn, form, submit, validate } from '@angular/forms/signals';
import type { SchemaPath } from '@angular/forms/signals';
import { ApiError } from '../../core/api/api-error';

const NAME_MAX = 80;
const PASSWORD_MIN = 8;
/** bcrypt ignores what goes past 72 bytes, and an accented letter takes two. */
const PASSWORD_MAX_BYTES = 72;

export function nameRules(path: SchemaPath<string>): void {
  validate(path, ({ value }) => {
    const name = value().trim();
    if (!name) {
      return { kind: 'required', message: 'Escribe tu nombre.' };
    }
    return name.length > NAME_MAX
      ? { kind: 'maxLength', message: `Usa ${NAME_MAX} letras o menos.` }
      : undefined;
  });
}

export function newPasswordRules(path: SchemaPath<string>): void {
  validate(path, ({ value }) => {
    if (value().length < PASSWORD_MIN) {
      return { kind: 'minLength', message: `Usa al menos ${PASSWORD_MIN} caracteres.` };
    }
    return new TextEncoder().encode(value()).length > PASSWORD_MAX_BYTES
      ? { kind: 'maxLength', message: 'Es demasiado larga. Quítale algunos caracteres.' }
      : undefined;
  });
}

/**
 * A form that saves through the API and shows what the server rejects.
 *
 * The server's errors stay out of Signal Forms on purpose: there they keep the form invalid until
 * the marked field changes. A wrong password is reported on the email, so correcting only the
 * password would never let the person try again.
 */
export class AccountForm<T extends object> {
  readonly fields: FieldTree<T>;
  readonly submitting: Signal<boolean>;
  /** Problem that does not belong to any field, such as having no connection. */
  readonly message: Signal<string>;
  private readonly failure: WritableSignal<ApiError | null>;

  constructor(
    private readonly model: WritableSignal<T>,
    schema: SchemaFn<T>,
  ) {
    this.fields = form(model, schema);
    this.submitting = computed(() => this.fields().submitting());
    this.failure = linkedSignal<T, ApiError | null>({ source: model, computation: () => null });
    this.message = computed(() => {
      const failure = this.failure();
      const isShownInField = Object.keys(failure?.fieldErrors ?? {}).some(
        (name) => name in model(),
      );
      return failure && !isShownInField ? failure.message : '';
    });
  }

  /** What to show under a field. Nothing until the person leaves it or tries to submit. */
  error(name: keyof T & string): string {
    const field = this.field(name)();
    const own = field.touched() ? field.errors()[0]?.message : undefined;
    return own ?? this.failure()?.fieldErrors[name] ?? '';
  }

  /** Runs the action if the form is valid. Otherwise, or if the API rejects it, goes to the error. */
  async submit(action: (value: T) => Promise<void>): Promise<boolean> {
    this.failure.set(null);
    await submit(this.fields, async () => {
      try {
        await action(this.model());
      } catch (error) {
        if (!(error instanceof ApiError)) {
          throw error;
        }
        this.failure.set(error);
      }
      return undefined;
    });

    const names = Object.keys(this.model()) as (keyof T & string)[];
    const rejected = names.find((name) => this.error(name));
    if (rejected) {
      this.field(rejected)().focusBoundControl();
    }
    return !rejected && this.failure() === null;
  }

  private field(name: keyof T & string): FieldTree<unknown> {
    return (this.fields as unknown as Record<string, FieldTree<unknown>>)[name];
  }
}
