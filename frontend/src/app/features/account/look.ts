import type { AccountChanges } from '../../core/session/session';
import { THEMES, ThemeId } from '../../shared/ui/themes';

export type Look = Pick<AccountChanges, 'theme_id' | 'font_id'>;

const initialFont = (theme?: ThemeId | null) => THEMES.find(({ id }) => id === theme)?.font;

/** What changes with a theme. The font follows it until the person picks one of their own. */
export function changeTheme(
  theme: ThemeId,
  current: { theme_id?: ThemeId | null; font_id?: Look['font_id'] | null },
): Look {
  const font = current.font_id === initialFont(current.theme_id) ? initialFont(theme) : undefined;
  return { theme_id: theme, ...(font && { font_id: font }) };
}
