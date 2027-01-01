import { useTheme } from '../ThemeProvider';
import type { MenuItem } from './Menu';

/** Keep the menu open to compare themes in place. */
export function useThemeMenuItems(): MenuItem[] {
  const { theme, setTheme } = useTheme();
  return (['light', 'dark', 'auto'] as const).map((mode): MenuItem => ({
    id: mode, section: mode === 'light' ? 'Theme' : undefined,
    label: { light: 'Light', dark: 'Dark', auto: 'Use system setting' }[mode],
    kind: 'radio', checked: theme === mode, keepOpen: true,
    onSelect: () => setTheme(mode),
  }));
}
