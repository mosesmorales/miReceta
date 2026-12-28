import { dropIndex, moveItem } from './sortable';

it('moves an element to another place', () => {
  expect(moveItem(['a', 'b', 'c'], { from: 0, to: 2 })).toEqual(['b', 'c', 'a']);
  expect(moveItem(['a', 'b', 'c'], { from: 2, to: 0 })).toEqual(['c', 'a', 'b']);
});

describe('dropIndex', () => {
  const slots = [
    { top: 0, height: 100 },
    { top: 110, height: 40 },
    { top: 160, height: 100 },
  ];

  it.each([
    [0, 10, 0],
    [0, 31, 1],
    [0, 500, 2],
    [2, -20, 2],
    [2, -31, 1],
    [2, -500, 0],
  ])('from %s, dragged %s px, lands in %s', (from, distance, to) => {
    expect(dropIndex(slots, from, distance)).toBe(to);
  });
});
