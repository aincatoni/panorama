import { useColorScheme } from 'react-native';
import { getThemeColors, type ThemeColors } from '../theme/tokens';
import { useAuth } from './useAuth';

export interface AppTheme {
  scheme: 'light' | 'dark';
  isDark: boolean;
  colors: ThemeColors;
}

export function useAppTheme(): AppTheme {
  const systemScheme = useColorScheme();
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
  };
}
