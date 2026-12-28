import { applyFont } from './fonts';

describe('applyFont', () => {
  it('puts the pairing on the element and replaces the previous one', () => {
    const element = document.createElement('article');
    applyFont(element, 'maquina');
    applyFont(element, 'pasteleria');
    expect(element.getAttribute('data-font')).toBe('pasteleria');
  });

  it('goes back to the pairing of the container with null', () => {
    const element = document.createElement('article');
    applyFont(element, 'maquina');
    applyFont(element, null);
    expect(element.hasAttribute('data-font')).toBe(false);
  });
});
