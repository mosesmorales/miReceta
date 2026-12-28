import { fitInside } from './shrink-photo';

it.each([
  [4000, 3000, 2000, 1500],
  [3000, 6000, 1000, 2000],
  [800, 600, 800, 600],
  [9000, 1, 2000, 1],
])('fits %s × %s into %s × %s', (width, height, newWidth, newHeight) => {
  expect(fitInside(width, height)).toEqual({ width: newWidth, height: newHeight });
});
