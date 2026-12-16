export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  primary: string;
  onPrimary: string;
  link: string;
  destructive: string;
  onDestructive: string;
  destructiveText: string;
  successText: string;
  warningText: string;
  border: string;
}

export const LIGHT_COLORS: ThemeColors = {
  background: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  textPrimary: '#1C1C1E',
  textSecondary: '#525257',
  primary: '#0062CC',
  onPrimary: '#FFFFFF',
  link: '#005BB5',
  destructive: '#C41E1E',
  onDestructive: '#FFFFFF',
  destructiveText: '#B91C1C',
  successText: '#166534',
  warningText: '#92400E',
  border: '#76767A',
};

export const DARK_COLORS: ThemeColors = {
  background: '#000000',
  surface: '#1C1C1E',
  surfaceElevated: '#2C2C2E',
  textPrimary: '#FFFFFF',
  textSecondary: '#AEAEB2',
  primary: '#0062CC',
  onPrimary: '#FFFFFF',
  link: '#5EB0FF',
  destructive: '#C41E1E',
  onDestructive: '#FFFFFF',
  destructiveText: '#FF6961',
  successText: '#4ADE80',
  warningText: '#FBBF24',
  border: '#6E6E73',
};

export function getThemeColors(scheme: 'light' | 'dark' | null | undefined): ThemeColors {
  return scheme === 'dark' ? DARK_COLORS : LIGHT_COLORS;
}
