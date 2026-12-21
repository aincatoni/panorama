import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AccessibleButton } from '../../components/AccessibleButton';
import { CategoryChip } from '../../components/CategoryChip';
import { appContainer } from '../../composition';
import { TEST_IDS } from '../../constants/testIds';
import { getErrorMessage } from '../../domain/errors';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuth } from '../../hooks/useAuth';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { FONT_SCALE_LIMITS, INPUT_TEXT_STYLE, TYPOGRAPHY } from '../../theme/typography';
import type { ThemePreference } from '../../types/auth';
import type { EventCategory } from '../../types/event';

const ALL_CATEGORIES: EventCategory[] = [
  'tech',
  'music',
  'sports',
  'community',
  'study',
  'other',
];

const REMINDER_OPTIONS = [15, 30, 60] as const;

const THEME_OPTIONS: {
  key: ThemePreference;
  label: string;
  testID: string;
}[] = [
  { key: 'system', label: 'Sistema', testID: TEST_IDS.profile.themeSystem },
  { key: 'light', label: 'Claro', testID: TEST_IDS.profile.themeLight },
  { key: 'dark', label: 'Oscuro', testID: TEST_IDS.profile.themeDark },
];

export default function ProfileScreen() {
  const { profile, updateProfile, signOut } = useAuth();
  const { colors, isDark, fontScale } = useAppTheme();

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const [preferredCategoriesDraft, setPreferredCategoriesDraft] = useState<
    EventCategory[] | null
  >(null);
  const [reminderMinutesDraft, setReminderMinutesDraft] = useState<number | null>(null);
  const [themePreferenceDraft, setThemePreferenceDraft] =
    useState<ThemePreference | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const displayName = displayNameDraft ?? profile?.displayName ?? '';
  const preferredCategories =
    preferredCategoriesDraft ?? profile?.preferredCategories ?? [];
  const reminderMinutes =
    reminderMinutesDraft ?? profile?.defaultReminderMinutes ?? 30;
  const themePreference =
    themePreferenceDraft ?? profile?.themePreference ?? 'system';

  const toggleCategory = (category: EventCategory) => {
    setPreferredCategoriesDraft((prev) => {
      const base = prev ?? profile?.preferredCategories ?? [];
      return base.includes(category)
        ? base.filter((item) => item !== category)
        : [...base, category];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    setErrorText(null);
    try {
      await updateProfile({
        displayName,
        preferredCategories,
        defaultReminderMinutes: reminderMinutes,
        themePreference,
      });
      setDisplayNameDraft(null);
      setPreferredCategoriesDraft(null);
      setReminderMinutesDraft(null);
      setThemePreferenceDraft(null);
      void appContainer.haptics.notify('success');
      setFeedback('Perfil actualizado.');
    } catch (err) {
      setErrorText(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmSignOut = () => {
    Alert.alert('Cerrar sesión', '¿Seguro que deseas salir de Panorama?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar sesión',
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

  return (
    <ScrollView
      key={`fs-${fontScale}`}
      contentInsetAdjustmentBehavior="automatic"
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary }]}>
          Cuenta autenticada
        </Text>
        <Text style={[TYPOGRAPHY.headline, { color: colors.textPrimary }]}>
          {profile?.email ?? ''}
        </Text>

        <View style={styles.field}>
          <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
            Nombre visible
          </Text>
          <TextInput
            value={displayName}
            onChangeText={setDisplayNameDraft}
            autoCapitalize="none"
            testID={TEST_IDS.profile.displayNameInput}
            accessibilityLabel="Nombre visible"
            returnKeyType="done"
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
            style={[
              styles.input,
              INPUT_TEXT_STYLE,
              {
                backgroundColor: colors.background,
                color: colors.textPrimary,
                borderColor: colors.border,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[TYPOGRAPHY.title3, { color: colors.textPrimary }]}
        >
          Categorías favoritas
        </Text>
        <View style={styles.chipsWrap}>
          {ALL_CATEGORIES.map((category) => (
            <CategoryChip
              key={category}
              category={category}
              selected={preferredCategories.includes(category)}
              onPress={() => toggleCategory(category)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[TYPOGRAPHY.title3, { color: colors.textPrimary }]}
        >
          Recordatorio por defecto
        </Text>
        <View style={styles.rowOptions}>
          {REMINDER_OPTIONS.map((minutes) => {
            const selected = reminderMinutes === minutes;
            return (
              <Pressable
                key={minutes}
                onPress={() => setReminderMinutesDraft(minutes)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Recordatorio ${minutes} minutos antes`}
                style={[
                  styles.optionButton,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={FONT_SCALE_LIMITS.control}
                  style={[
                    TYPOGRAPHY.subheadline,
                    {
                      color: selected ? colors.onPrimary : colors.textPrimary,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {minutes} min
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text
          accessibilityRole="header"
          style={[TYPOGRAPHY.title3, { color: colors.textPrimary }]}
        >
          Apariencia
        </Text>
        <View style={styles.rowOptions}>
          {THEME_OPTIONS.map((opt) => {
            const selected = themePreference === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setThemePreferenceDraft(opt.key)}
                testID={opt.testID}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Apariencia ${opt.label}`}
                style={[
                  styles.optionButton,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={FONT_SCALE_LIMITS.control}
                  style={[
                    TYPOGRAPHY.subheadline,
                    {
                      color: selected ? colors.onPrimary : colors.textPrimary,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {feedback ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[TYPOGRAPHY.subheadline, { color: colors.successText }]}
        >
          {feedback}
        </Text>
      ) : null}

      {errorText ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[TYPOGRAPHY.subheadline, { color: colors.destructiveText }]}
        >
          {errorText}
        </Text>
      ) : null}

      <AccessibleButton
        label="Guardar cambios"
        loading={saving}
        onPress={() => {
          void handleSave();
        }}
        testID={TEST_IDS.profile.saveButton}
      />

      <AccessibleButton
        label="Cerrar sesión"
        variant="destructive"
        icon="log-out-outline"
        onPress={confirmSignOut}
        testID={TEST_IDS.profile.signOutButton}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  card: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  field: {
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  section: {
    gap: SPACING.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  rowOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  optionButton: {
    flex: 1,
    minWidth: 90,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
