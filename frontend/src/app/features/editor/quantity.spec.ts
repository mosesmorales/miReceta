import { formatQuantity, parseQuantity } from './quantity';

describe('parseQuantity', () => {
  it.each([
    ['', null],
    ['2', 2],
    ['1.5', 1.5],
    ['1,5', 1.5],
    ['1,000', 1000],
    ['.25', 0.25],
    ['1/3', 0.333],
    ['1 / 2', 0.5],
    ['1 1/2', 1.5],
    ['½', 0.5],
    ['1½', 1.5],
    ['1 ¾', 1.75],
  ])('reads "%s" as %s', (text, value) => {
    expect(parseQuantity(text)).toBe(value);
  });

  it.each(['dos', '1/0', '1/', '-1', '1 2', '1e3'])('rejects "%s"', (text) => {
    expect(parseQuantity(text)).toBeUndefined();
  });
});

describe('formatQuantity', () => {
  it.each([
    [null, ''],
    [500, '500'],
    [1.5, '1 1/2'],
    [0.333, '1/3'],
    [0.33, '0.33'],
    [1.35, '1.35'],
    [2.005, '2.005'],
  ])('writes %s as "%s"', (value, text) => {
    expect(formatQuantity(value)).toBe(text);
  });
});
