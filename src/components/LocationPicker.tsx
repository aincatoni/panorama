import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { appContainer } from '../composition';
import { TEST_IDS } from '../constants/testIds';
import { getErrorMessage, isAppError } from '../domain/errors';
import { useAppTheme } from '../hooks/useAppTheme';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../theme/spacing';
import { FONT_SCALE_LIMITS, INPUT_TEXT_STYLE, TYPOGRAPHY } from '../theme/typography';
import { AccessibleButton } from './AccessibleButton';
import { PermissionRationaleModal } from './PermissionRationaleModal';

export interface LocationPickerProps {
  locationName: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  onChangeLocationName: (value: string) => void;
  onChangeAddress: (value: string) => void;
  onCaptureCoordinates: (coords: {
    latitude: number;
    longitude: number;
    locationName: string | null;
    address: string | null;
  }) => void;
}

export function LocationPicker({
  locationName,
  address,
  latitude,
  longitude,
  onChangeLocationName,
  onChangeAddress,
  onCaptureCoordinates,
}: LocationPickerProps) {
  const { colors, isDark } = useAppTheme();
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [rationaleVisible, setRationaleVisible] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);

  const runCapture = async () => {
    setRationaleVisible(false);
    setLoading(true);
    setErrorText(null);
    try {
      const captured = await appContainer.locationService.captureCurrentLocation();
      onCaptureCoordinates(captured);
      void appContainer.haptics.notify('success');
    } catch (err) {
      if (isAppError(err) && err.code === 'PERMISSION_BLOCKED') {
        setPermissionBlocked(true);
        setRationaleVisible(true);
      } else {
        setErrorText(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePressUseGps = async () => {
    setErrorText(null);
    const status = await appContainer.locationService.getPermissionStatus();
    if (status.granted) {
      await runCapture();
      return;
    }
    setPermissionBlocked(!status.canAskAgain);
    setRationaleVisible(true);
  };

  return (
    <View style={styles.container}>
      <AccessibleButton
        label="Usar mi ubicación actual"
        variant="secondary"
        icon="locate-outline"
        loading={loading}
        onPress={() => {
          void handlePressUseGps();
        }}
        testID={TEST_IDS.eventForm.useGpsButton}
      />

      {latitude !== null && longitude !== null ? (
        <View
          style={[
            styles.coordsBadge,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
            },
          ]}
        >
          <Ionicons name="checkmark-circle-outline" size={16} color={colors.successText} />
          <Text style={[TYPOGRAPHY.footnote, { color: colors.successText }]}>
            Coordenadas GPS: {latitude.toFixed(4)}, {longitude.toFixed(4)}
          </Text>
        </View>
      ) : null}

      {errorText ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[TYPOGRAPHY.footnote, { color: colors.destructiveText }]}
        >
          {errorText}
        </Text>
      ) : null}

      <View style={styles.field}>
        <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
          Nombre del lugar
        </Text>
        <TextInput
          value={locationName}
          onChangeText={onChangeLocationName}
          placeholder="Ej. Campus Central o Parque Bustamante"
          placeholderTextColor={colors.textSecondary}
          testID={TEST_IDS.eventForm.locationNameInput}
          accessibilityLabel="Nombre del lugar del evento"
          maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
          style={[
            styles.input,
            INPUT_TEXT_STYLE,
            {
              backgroundColor: colors.surface,
              color: colors.textPrimary,
              borderColor: colors.border,
            },
          ]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
          Dirección
        </Text>
        <TextInput
          value={address}
          onChangeText={onChangeAddress}
          placeholder="Ej. Av. Providencia 123, Santiago"
          placeholderTextColor={colors.textSecondary}
          testID={TEST_IDS.eventForm.addressInput}
          accessibilityLabel="Dirección del evento"
          maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
          style={[
            styles.input,
            INPUT_TEXT_STYLE,
            {
              backgroundColor: colors.surface,
              color: colors.textPrimary,
              borderColor: colors.border,
            },
          ]}
        />
      </View>

      <PermissionRationaleModal
        visible={rationaleVisible}
        icon="location-outline"
        title={
          permissionBlocked
            ? 'Ubicación bloqueada en Ajustes'
            : 'Usar tu ubicación mientras usas la app'
        }
        message={
          permissionBlocked
            ? 'Habilita el acceso a ubicación en Ajustes de iOS para autocompletar la dirección y mostrar el pronóstico del clima.'
            : 'Panorama usa tu ubicación únicamente en primer plano (whenInUse) para completar el lugar del evento y consultar el clima.'
        }
        blocked={permissionBlocked}
        confirmLabel="Permitir ubicación"
        onConfirm={() => {
          void runCapture();
        }}
        onOpenSettings={() => {
          setRationaleVisible(false);
          void appContainer.locationService.openSettings();
        }}
        onCancel={() => {
          setRationaleVisible(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm + 4,
  },
  coordsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  field: {
    gap: SPACING.xs,
  },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
});
