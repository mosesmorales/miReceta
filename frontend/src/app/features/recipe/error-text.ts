import { ApiError } from '../../core/api/api-error';

/** The most precise message of a failed call. What is not a failure of the API is thrown again. */
export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) {
    throw error;
  }
  return Object.values(error.fieldErrors)[0] ?? error.message;
}
