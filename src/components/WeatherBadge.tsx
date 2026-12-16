import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { describeWeatherCode } from '../domain/weatherHelpers';
import { useAppTheme } from '../hooks/useAppTheme';
import { RADIUS, SPACING } from '../theme/spacing';
import { TYPOGRAPHY } from '../theme/typography';
import type { WeatherSummary } from '../types/weather';

export interface WeatherBadgeProps {
  weather: WeatherSummary | null | undefined;
  isLoading: boolean;
  isError: boolean;
  testID?: string;
}

export function WeatherBadge({
  weather,
  isLoading,
  isError,
  testID,
}: WeatherBadgeProps) {
  const { colors, isDark } = useAppTheme();

  if (isLoading) {
    return (
      <View
        testID={testID}
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <ActivityIndicator size="small" color={colors.link} />
        <Text style={[TYPOGRAPHY.subheadline, { color: colors.textSecondary }]}>
          Consultando pronóstico Open-Meteo...
        </Text>
      </View>
    );
  }

  if (isError || !weather) {
    return (
      <View
        testID={testID}
        accessibilityRole="text"
        accessibilityLabel="Pronóstico del clima no disponible por ahora"
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <Ionicons name="cloud-offline-outline" size={20} color={colors.textSecondary} />
        <Text style={[TYPOGRAPHY.subheadline, { color: colors.textSecondary }]}>
          Pronóstico del clima no disponible por ahora.
        </Text>
      </View>
    );
  }

  const info = describeWeatherCode(weather.weatherCode);
  const label = `Clima estimado: ${info.label}, máxima ${weather.tempMaxC} grados, mínima ${weather.tempMinC} grados, probabilidad de lluvia ${weather.precipitationProb} por ciento`;

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <Ionicons name={info.icon} size={24} color={colors.link} />
      <View style={styles.textGroup}>
        <Text style={[TYPOGRAPHY.headline, { color: colors.textPrimary }]}>
          {info.label} · {weather.tempMaxC}° / {weather.tempMinC}°C
        </Text>
        <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary }]}>
          Probabilidad de lluvia: {weather.precipitationProb}% · Open-Meteo
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 4,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
});
