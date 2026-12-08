import { LightPalette, ThemePalette } from './tokens';

export function useTheme(): { palette: ThemePalette; isDark: boolean } {
  return {
    palette: LightPalette,
    isDark: false,
  };
}
