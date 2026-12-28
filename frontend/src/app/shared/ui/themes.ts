/** Themes with a file in `styles/themes/`. The id is what `data-theme` and the API use. */
export const THEMES = [{ id: 'fresita', name: 'Fresita' }] as const;

export type ThemeId = (typeof THEMES)[number]['id'];
