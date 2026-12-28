import { apiQuery, apiUrl } from './api-request';

describe('apiUrl', () => {
  it('fills in and escapes the path params', () => {
    expect(apiUrl('/recipes/{id}/share', { id: 'a/b' })).toBe('/api/recipes/a%2Fb/share');
  });

  it('refuses to call an address with a missing param', () => {
    expect(() => apiUrl('/recipes/{id}', {})).toThrow('Missing "id"');
  });
});

describe('apiQuery', () => {
  it('drops empty filters and keeps zero', () => {
    expect(apiQuery({ search: '', category: undefined, tag: null, page: 0 })).toEqual({ page: 0 });
  });

  it('sends booleans the way Laravel validates them', () => {
    expect(apiQuery({ favorite: true, archived: false })).toEqual({ favorite: 1, archived: 0 });
  });
});
