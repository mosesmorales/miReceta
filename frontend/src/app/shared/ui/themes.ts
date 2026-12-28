import type { FontId } from '../fonts/fonts';

/**
 * Themes with a file in `styles/themes/`. The id is what `data-theme` and the API use; the font is
 * the pairing each theme starts with.
 */
export const THEMES = [
  { id: 'aesthetic', name: 'Aesthetic', font: 'elegante' },
  { id: 'fresita', name: 'Fresita', font: 'redondita' },
  { id: 'conchita', name: 'Conchita', font: 'pasteleria' },
  { id: 'matcha', name: 'Matcha', font: 'cuaderno' },
  { id: 'moras', name: 'Moras de noche', font: 'caricatura' },
] as const satisfies readonly { id: string; name: string; font: FontId }[];

export type ThemeId = (typeof THEMES)[number]['id'];
