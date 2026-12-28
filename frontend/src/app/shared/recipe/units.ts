import { toFractionParts } from '../fraction/fraction-parts';

const PLURALS = {
  g: 'g',
  kg: 'kg',
  ml: 'ml',
  l: 'l',
  taza: 'tazas',
  cucharada: 'cucharadas',
  cucharadita: 'cucharaditas',
  pieza: 'piezas',
  pizca: 'pizcas',
  'al gusto': 'al gusto',
} as const;

export type Unit = keyof typeof PLURALS;

/** "1 taza", "½ taza", but "1½ tazas". */
export function unitName(unit: Unit, quantity: number): string {
  const parts = toFractionParts(quantity);
  // What is written as 1 is singular, even if scaling left it at 1.002.
  const isPlural = parts
    ? parts.whole > 1 || (parts.whole === 1 && !!parts.fraction)
    : quantity > 1;
  return isPlural ? PLURALS[unit] : unit;
}
