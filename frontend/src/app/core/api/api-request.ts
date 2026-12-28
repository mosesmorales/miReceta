export const API_PREFIX = '/api';

type QueryValue = string | number;

/** Fills in the `{param}` parts of a contract path. */
export function apiUrl(path: string, params: object = {}): string {
  const values = params as Record<string, unknown>;

  return (
    API_PREFIX +
    path.replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = values[name];
      if (value === undefined || value === null || value === '') {
        throw new Error(`Missing "${name}" for ${path}`);
      }
      return encodeURIComponent(String(value));
    })
  );
}

/** Drops empty filters and sends booleans as 1 or 0, the only form Laravel's `boolean` rule accepts. */
export function apiQuery(query: object = {}): Record<string, QueryValue | QueryValue[]> {
  return Object.fromEntries(
    Object.entries(query)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([name, value]) => [name, typeof value === 'boolean' ? Number(value) : value]),
  );
}
