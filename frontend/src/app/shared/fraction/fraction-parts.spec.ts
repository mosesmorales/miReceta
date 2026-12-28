import { toFractionParts } from './fraction-parts';

describe('toFractionParts', () => {
  const written = (value: number) => {
    const parts = toFractionParts(value);
    if (!parts) return null;
    const { whole, fraction } = parts;
    return fraction ? `${whole} ${fraction.numerator}/${fraction.denominator}` : `${whole}`;
  };

  it.each([
    [0.5, '0 1/2'],
    [0.25, '0 1/4'],
    [0.75, '0 3/4'],
    [0.125, '0 1/8'],
    [0.875, '0 7/8'],
    [1.5, '1 1/2'],
    [0.333, '0 1/3'],
    [0.667, '0 2/3'],
    [2.67, '2 2/3'],
    [3, '3'],
    [0, '0'],
  ])('reads %s as %s', (value, expected) => {
    expect(written(value)).toBe(expected);
  });

  it('survives thirds that were rounded and then scaled', () => {
    expect(written(0.333 * 1.5)).toBe('0 1/2');
    expect(written(0.333 * 6)).toBe('2');
    expect(written(0.667 * 4)).toBe('2 2/3');
  });

  it('does not force what is not a kitchen fraction', () => {
    expect(written(1.35)).toBeNull();
    expect(written(0.2)).toBeNull();
    expect(written(0.005)).toBeNull();
    expect(written(-1)).toBeNull();
    expect(written(NaN)).toBeNull();
  });
});
