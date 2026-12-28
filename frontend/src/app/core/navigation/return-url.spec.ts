import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps addresses inside the site', () => {
    expect(safeReturnUrl('/recetas/1?paso=2')).toBe('/recetas/1?paso=2');
  });

  it.each(['//evil.example', '/\\evil.example', 'https://evil.example', '', null, ['/a']])(
    'replaces %s with the home page',
    (value) => {
      expect(safeReturnUrl(value)).toBe('/');
    },
  );
});
