export interface ThemePalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  glassFill: string;
  glassFillStrong: string;
  glassBorder: string;
  glassHighlight: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryBright: string;
  primarySoft: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  tabBar: string;
}

export const LightPalette: ThemePalette = {
  background: '#EAF8FF',
  surface: 'rgba(255, 255, 255, 0.72)',
  surfaceElevated: 'rgba(255, 255, 255, 0.86)',
  surfaceMuted: 'rgba(232, 246, 255, 0.72)',
  glassFill: 'rgba(255, 255, 255, 0.62)',
  glassFillStrong: 'rgba(255, 255, 255, 0.82)',
  glassBorder: 'rgba(255, 255, 255, 0.84)',
  glassHighlight: 'rgba(255, 255, 255, 0.96)',
  border: 'rgba(255, 255, 255, 0.78)',
  borderSubtle: 'rgba(14, 116, 144, 0.10)',
  text: '#091E2C',
  textSecondary: '#355166',
  textMuted: '#637F94',
  primary: '#00A884',
  primaryBright: '#00D4A1',
  primarySoft: 'rgba(0, 196, 154, 0.14)',
  primaryText: '#FFFFFF',
  accent: '#0EA5E9',
  accentSoft: 'rgba(14, 165, 233, 0.14)',
  success: '#059669',
  successSoft: 'rgba(16, 185, 129, 0.15)',
  warning: '#EA580C',
  warningSoft: 'rgba(249, 115, 22, 0.15)',
  danger: '#E11D48',
  dangerSoft: 'rgba(244, 63, 94, 0.14)',
  protein: '#0284C7',
  carbs: '#F59E0B',
  fat: '#EC4899',
  fiber: '#10B981',
  tabBar: 'rgba(255, 255, 255, 0.76)',
};

export const DarkPalette: ThemePalette = LightPalette;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
} as const;

export const Radii = {
  sm: 10,
  md: 16,
  lg: 24,
  full: 999,
} as const;
