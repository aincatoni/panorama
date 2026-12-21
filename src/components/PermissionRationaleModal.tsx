import { Modal, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TEST_IDS } from '../constants/testIds';
import { useAppTheme } from '../hooks/useAppTheme';
import { RADIUS, SPACING } from '../theme/spacing';
import { TYPOGRAPHY } from '../theme/typography';
import { AccessibleButton } from './AccessibleButton';

export interface PermissionRationaleModalProps {
  visible: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  blocked?: boolean;
  confirmLabel?: string;
  onConfirm: () => void;
  onOpenSettings?: () => void;
  onCancel: () => void;
  onDismiss?: () => void;
}

export function PermissionRationaleModal({
  visible,
  icon,
  title,
  message,
  blocked = false,
  confirmLabel = 'Continuar',
  onConfirm,
  onOpenSettings,
  onCancel,
  onDismiss,
}: PermissionRationaleModalProps) {
  const { colors } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      onDismiss={onDismiss}
      accessibilityViewIsModal
    >
      <View style={styles.backdrop}>
        <View
          testID={TEST_IDS.permissionModal.container}
          style={[
            styles.dialog,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              borderWidth: StyleSheet.hairlineWidth,
            },
          ]}
        >
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={36} color={colors.link} />
          </View>

          <Text
            testID={TEST_IDS.permissionModal.title}
            accessibilityRole="header"
            style={[TYPOGRAPHY.title3, styles.centered, { color: colors.textPrimary }]}
          >
            {title}
          </Text>

          <Text
            style={[
              TYPOGRAPHY.body,
              styles.centered,
              { color: colors.textSecondary },
            ]}
          >
            {message}
          </Text>

          <View style={styles.actions}>
            {blocked && onOpenSettings ? (
              <AccessibleButton
                label="Abrir Ajustes de iOS"
                onPress={onOpenSettings}
                icon="settings-outline"
                testID={TEST_IDS.permissionModal.settingsButton}
              />
            ) : (
              <AccessibleButton
                label={confirmLabel}
                onPress={onConfirm}
                testID={TEST_IDS.permissionModal.confirmButton}
              />
            )}
            <AccessibleButton
              label="Ahora no"
              variant="secondary"
              onPress={onCancel}
              testID={TEST_IDS.permissionModal.cancelButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  dialog: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  iconWrap: {
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  actions: {
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
});
