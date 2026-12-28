/** The 6 font pairings of docs/PLAN.md, section 7, and the one of the Aesthetic theme. Their CSS lives in fonts.css. */
export const FONTS = [
  { id: 'elegante', name: 'Elegante' },
  { id: 'redondita', name: 'Redondita' },
  { id: 'cuaderno', name: 'Cuaderno' },
  { id: 'caricatura', name: 'Caricatura' },
  { id: 'pasteleria', name: 'Pastelería' },
  { id: 'maquina', name: 'Máquina de escribir' },
  { id: 'clarita', name: 'Clarita' },
] as const;

export type FontId = (typeof FONTS)[number]['id'];

/**
 * Applies a pairing to an element and everything inside it. The browser then downloads its files.
 * With `null` the element goes back to the pairing of its container, such as the account's.
 *
 * In a template, `[attr.data-font]="fontId"` does the same.
 */
export function applyFont(element: HTMLElement, fontId: FontId | null): void {
  if (fontId === null) {
    delete element.dataset['font'];
  } else {
    element.dataset['font'] = fontId;
  }
}
