import { type ComponentRef, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccessibleButton } from '../../components/AccessibleButton';
import { TEST_IDS } from '../../constants/testIds';
import { getErrorMessage } from '../../domain/errors';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuth } from '../../hooks/useAuth';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { FONT_SCALE_LIMITS, INPUT_TEXT_STYLE, TYPOGRAPHY } from '../../theme/typography';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { colors, fontScale } = useAppTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const handleSubmit = async () => {
    setErrorText(null);
    setSubmitting(true);
    try {
      await signIn({ email, password });
    } catch (err) {
      setErrorText(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView key={`fs-${fontScale}`} style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
                <Ionicons name="compass-outline" size={26} color={colors.onPrimary} />
              </View>
              <Text
                accessibilityRole="header"
                style={[TYPOGRAPHY.largeTitle, { color: colors.textPrimary }]}
              >
                Panorama
              </Text>
            </View>
            <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
              Inicia sesión para descubrir y organizar panoramas.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
                Correo electrónico
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="tu@correo.cl"
                placeholderTextColor={colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                testID={TEST_IDS.auth.emailInput}
                accessibilityLabel="Correo electrónico"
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
                Contraseña
              </Text>
              <View
                style={[
                  styles.passwordRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <TextInput
                  ref={passwordRef}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    void handleSubmit();
                  }}
                  testID={TEST_IDS.auth.passwordInput}
                  accessibilityLabel="Contraseña"
                  maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
                  style={[
                    styles.passwordInput,
                    INPUT_TEXT_STYLE,
                    { color: colors.textPrimary },
                  ]}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  testID={TEST_IDS.auth.togglePasswordButton}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  style={styles.eyeButton}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>
            </View>

            {errorText ? (
              <Text
                testID={TEST_IDS.auth.errorText}
                accessibilityLiveRegion="polite"
                style={[TYPOGRAPHY.subheadline, { color: colors.destructiveText }]}
              >
                {errorText}
              </Text>
            ) : null}

            <AccessibleButton
              label="Iniciar sesión"
              loading={submitting}
              onPress={() => {
                void handleSubmit();
              }}
              testID={TEST_IDS.auth.loginButton}
            />
          </View>

          <Link href="/(auth)/register" asChild>
            <Pressable
              testID={TEST_IDS.auth.goToRegisterLink}
              accessibilityRole="link"
              accessibilityLabel="Crear una cuenta nueva"
              style={styles.linkButton}
            >
              <Text style={[TYPOGRAPHY.callout, { color: colors.link, fontWeight: '600' }]}>
                ¿No tienes cuenta? Regístrate
              </Text>
            </Pressable>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    justifyContent: 'center',
    gap: SPACING.md,
  },
  header: {
    gap: SPACING.xs + 2,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    gap: SPACING.sm + 4,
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
  passwordRow: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
  },
  passwordInput: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: SPACING.sm,
  },
  eyeButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkButton: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
