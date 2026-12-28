/** Query param that remembers where the person was going before signing in. */
export const RETURN_PARAM = 'volver';

/** Accepts only addresses inside the site, because anyone can write the query param. */
export function safeReturnUrl(value: unknown): string {
  return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/';
}
