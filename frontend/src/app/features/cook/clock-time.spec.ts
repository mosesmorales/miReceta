import { clockTime } from './clock-time';

describe('clockTime', () => {
  it.each([
    [0, '00:00'],
    [65, '01:05'],
    [605, '10:05'],
    [3725, '1:02:05'],
    [86400, '24:00:00'],
  ])('writes %i seconds as %s', (seconds, text) => {
    expect(clockTime(seconds)).toBe(text);
  });
});
