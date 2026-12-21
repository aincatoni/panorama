import { useColorScheme, useWindowDimensions } from 'react-native';
import { getThemeColors, type ThemeColors } from '../theme/tokens';
import { useAuth } from './useAuth';

export interface AppTheme {
  scheme: 'light' | 'dark';
  isDark: boolean;
  colors: ThemeColors;
  fontScale: number;
}

export function useAppTheme(): AppTheme {
  const systemScheme = useColorScheme();
  const { fontScale } = useWindowDimensions();
  const { profile } = useAuth();

  const preference = profile?.themePreference ?? 'system';
  const scheme: 'light' | 'dark' =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  return {
    scheme,
    isDark: scheme === 'dark',
    colors: getThemeColors(scheme),
    fontScale,
  };
}
