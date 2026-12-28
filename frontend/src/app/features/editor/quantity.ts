import { toFractionParts } from '../../shared/fraction/fraction-parts';

const VULGAR_FRACTIONS = /[\u00BC-\u00BE\u2150-\u215E]/g;
const MIXED = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/;
const DECIMAL = /^(\d+\.?\d*|\.\d+)$/;

/** The API keeps 3 decimals. */
const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * Reads a quantity the way people write it: "2", "1.5", "1,5", "1/2", "1 1/2" or "1½".
 * Empty text is null, and text that is not a quantity is undefined.
 */
export function parseQuantity(text: string): number | null | undefined {
  const clean = text
    // The space keeps "1½" from becoming "11/2".
    .replace(VULGAR_FRACTIONS, (character) => ` ${character.normalize('NFKC')}`)
    .replace('\u2044', '/')
    .replace(/\s*\/\s*/, '/')
    // In Mexico the comma separates thousands: 1,000. With other lengths it is a decimal point.
    .replace(/(\d),(?=\d{3}(\D|$))/g, '$1')
    .replace(',', '.')
    .trim();

  if (!clean) {
    return null;
  }
  if (DECIMAL.test(clean)) {
    return round(Number(clean));
  }

  const [, whole = '0', numerator, denominator] = MIXED.exec(clean) ?? [];
  return Number(denominator) > 0
    ? round(Number(whole) + Number(numerator) / Number(denominator))
    : undefined;
}

/** Writes a quantity so that it can be edited: 1.5 as "1 1/2". It never changes the value. */
export function formatQuantity(value: number | null): string {
  if (value === null) {
    return '';
  }

  const { whole, fraction } = toFractionParts(value) ?? {};
  if (fraction) {
    const text = `${whole || ''} ${fraction.numerator}/${fraction.denominator}`.trim();
    if (parseQuantity(text) === value) {
      return text;
    }
  }
  return String(value);
}
