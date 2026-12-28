import { TestBed } from '@angular/core/testing';
import { Fraction } from './fraction';

describe('Fraction', () => {
  async function render(value: number): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Fraction);
    fixture.componentRef.setInput('value', value);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('draws the fraction and gives screen readers its words', async () => {
    const element = await render(1.333);

    expect(element.querySelector('[aria-hidden]')?.textContent).toBe('11⁄3');
    expect(element.querySelector('.sr-only')?.textContent).toBe('1 y un tercio');
  });

  it('leaves out the whole when it is zero', async () => {
    const element = await render(0.5);

    expect(element.querySelector('[aria-hidden]')?.textContent).toBe('1⁄2');
    expect(element.querySelector('.sr-only')?.textContent).toBe('medio');
  });

  it.each([
    [3, '3'],
    [1500, '1,500'],
    [1.35, '1.35'],
    [0.005, '0.005'],
  ])('writes %s as plain text', async (value, expected) => {
    const element = await render(value);

    expect(element.textContent?.trim()).toBe(expected);
    expect(element.querySelector('[aria-hidden]')).toBeNull();
  });
});
