import { TestBed } from '@angular/core/testing';
import { formatMinutes, formatSeconds } from './duration';
import { Ingredient, IngredientLine } from './ingredient-line';
import { readServings, scaleQuantity } from './servings';
import { unitName } from './units';

const plain = (text: string) => text.replace(/\s+/g, ' ').trim();

describe('scaleQuantity', () => {
  it.each([
    [0.5, 4, 6, 0.75],
    [2, 4, 6, 3],
    [0.333, 1, 12, 4],
    [1.667, 4, 12, 5],
    [1.35, 1, 2, 2.7],
  ])('turns %s for %s servings into %s servings', (quantity, from, to, expected) => {
    expect(scaleQuantity(quantity, { from, to, unit: 'taza' })).toBeCloseTo(expected, 6);
  });

  it('rounds what is weighed only when it changes', () => {
    expect(scaleQuantity(250, { from: 3, to: 4, unit: 'g' })).toBe(333);
    expect(scaleQuantity(12.5, { from: 3, to: 3, unit: 'g' })).toBe(12.5);
    expect(scaleQuantity(1, { from: 4, to: 6, unit: 'g' })).toBe(1.5);
  });
});

describe('readServings', () => {
  it('accepts what the API accepts', () => {
    expect(readServings('6', 4)).toBe(6);
    expect(readServings('100', 4)).toBe(100);
  });

  it.each([null, undefined, '', '0', '101', '-2', '1.5', 'seis'])('ignores %s', (param) => {
    expect(readServings(param, 4)).toBe(4);
  });
});

describe('unitName', () => {
  it.each([
    [1, 'taza'],
    [0.5, 'taza'],
    [1.002, 'taza'],
    [1.5, 'tazas'],
    [1.35, 'tazas'],
    [2, 'tazas'],
  ])('with %s says %s', (quantity, expected) => {
    expect(unitName('taza', quantity)).toBe(expected);
  });
});

describe('durations', () => {
  it('leaves out what is zero', () => {
    expect(plain(formatMinutes(80))).toBe('1 h 20 min');
    expect(plain(formatMinutes(120))).toBe('2 h');
    expect(plain(formatMinutes(0))).toBe('0 min');
    expect(plain(formatSeconds(90))).toBe('1 min 30 s');
    expect(plain(formatSeconds(3600))).toBe('1 h');
  });
});

describe('IngredientLine', () => {
  async function render(ingredient: Partial<Ingredient>, to = 4): Promise<string> {
    const fixture = TestBed.createComponent(IngredientLine);
    fixture.componentRef.setInput('ingredient', {
      name: 'Harina',
      quantity: null,
      unit: null,
      note: null,
      ...ingredient,
    });
    fixture.componentRef.setInput('from', 4);
    fixture.componentRef.setInput('to', to);
    await fixture.whenStable();
    const line = fixture.nativeElement as HTMLElement;
    // Only what screen readers say: the drawn fraction repeats it.
    line.querySelectorAll('[aria-hidden]').forEach((drawing) => drawing.remove());
    return plain(line.textContent ?? '');
  }

  it('writes the quantity for the servings being cooked', async () => {
    expect(await render({ quantity: 1, unit: 'taza', note: 'cernida' }, 6)).toBe(
      '1 y medio tazas Harina (cernida)',
    );
    expect(await render({ quantity: 2, name: 'huevos' }, 6)).toBe('3 huevos');
  });

  it('never puts a number to what is added to taste', async () => {
    expect(await render({ name: 'Sal', quantity: 1, unit: 'al gusto' })).toBe('Sal (al gusto)');
    expect(await render({ name: 'Canela', unit: 'pizca' })).toBe('Canela (pizca)');
    expect(await render({ name: 'Hielo' })).toBe('Hielo');
  });
});
