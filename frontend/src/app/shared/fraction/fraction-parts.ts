export interface CommonFraction {
  numerator: number;
  denominator: number;
  /** How it is read aloud: "tres cuartos". */
  words: string;
}

export interface FractionParts {
  whole: number;
  fraction: CommonFraction | null;
}

/** The fractions of a kitchen measuring set. */
const COMMON_FRACTIONS: CommonFraction[] = [
  { numerator: 1, denominator: 8, words: 'un octavo' },
  { numerator: 1, denominator: 4, words: 'un cuarto' },
  { numerator: 1, denominator: 3, words: 'un tercio' },
  { numerator: 3, denominator: 8, words: 'tres octavos' },
  { numerator: 1, denominator: 2, words: 'medio' },
  { numerator: 5, denominator: 8, words: 'cinco octavos' },
  { numerator: 2, denominator: 3, words: 'dos tercios' },
  { numerator: 3, denominator: 4, words: 'tres cuartos' },
  { numerator: 7, denominator: 8, words: 'siete octavos' },
];

/** Wide enough for ⅓ stored as 0.333 and then multiplied to serve more people. */
const TOLERANCE = 0.01;

/** Splits a quantity into a whole and a kitchen fraction, or returns null if it is not close to one. */
export function toFractionParts(value: number): FractionParts | null {
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }

  const rounded = Math.round(value);
  if (Math.abs(value - rounded) < TOLERANCE && (rounded > 0 || value === 0)) {
    return { whole: rounded, fraction: null };
  }

  const whole = Math.floor(value);
  const rest = value - whole;
  const fraction = COMMON_FRACTIONS.find(
    ({ numerator, denominator }) => Math.abs(rest - numerator / denominator) < TOLERANCE,
  );

  return fraction ? { whole, fraction } : null;
}
