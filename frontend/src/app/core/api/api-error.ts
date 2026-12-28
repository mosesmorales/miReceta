import { HttpErrorResponse } from '@angular/common/http';

const MESSAGES: Record<number, string> = {
  0: 'No pudimos conectarnos. Revisa tu internet e intenta otra vez.',
  401: 'Tu sesión terminó. Vuelve a entrar.',
  403: 'No tienes permiso para hacer esto.',
  404: 'No encontramos lo que buscas.',
  409: 'Esta receta cambió en otro lugar.',
  413: 'El archivo es demasiado grande.',
  419: 'Tu sesión terminó. Vuelve a entrar.',
  422: 'Revisa los datos marcados.',
  429: 'Fueron muchos intentos seguidos. Espera un momento.',
};
const DEFAULT_MESSAGE = 'Algo salió mal de nuestro lado. Intenta otra vez en un momento.';

/** Every failed call to the API ends up as one of these. `message` is ready to show. */
export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    /** HTTP status, or 0 when the server could not be reached. */
    readonly status: number,
    /** First validation message of each field, by its name in the contract. */
    readonly fieldErrors: Readonly<Record<string, string>> = {},
    /** Raw response, for the cases that carry data. */
    readonly body: unknown = null,
  ) {
    super(MESSAGES[status] ?? DEFAULT_MESSAGE);
  }

  static from(response: HttpErrorResponse): ApiError {
    return new ApiError(response.status, readFieldErrors(response.error), response.error);
  }
}

function readFieldErrors(body: unknown): Record<string, string> {
  const errors = (body as { errors?: unknown } | null)?.errors;
  if (typeof errors !== 'object' || errors === null) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(errors).flatMap(([field, messages]) =>
      Array.isArray(messages) && typeof messages[0] === 'string' ? [[field, messages[0]]] : [],
    ),
  );
}
