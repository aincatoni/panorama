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
import { Link, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccessibleButton } from '../../components/AccessibleButton';
import { appContainer } from '../../composition';
import { TEST_IDS } from '../../constants/testIds';
import { getErrorMessage } from '../../domain/errors';
import { validatePasswordConfirmation } from '../../domain/validators';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuth } from '../../hooks/useAuth';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { FONT_SCALE_LIMITS, INPUT_TEXT_STYLE, TYPOGRAPHY } from '../../theme/typography';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const { colors, fontScale } = useAppTheme();
  const router = useRouter();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const handleSubmit = async () => {
    setErrorText(null);
    setSubmitting(true);
    try {
      validatePasswordConfirmation(password, confirmPassword);
      const result = await signUp({ displayName, email, password });
      if (result.status === 'confirmation_required') {
        void appContainer.haptics.notify('success');
        setConfirmationEmail(result.email);
      }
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
            <Text
              accessibilityRole="header"
              style={[TYPOGRAPHY.largeTitle, { color: colors.textPrimary }]}
            >
              Crear cuenta
            </Text>
            <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
              Únete a Panorama y guarda tus eventos en iOS.
            </Text>
          </View>

          {confirmationEmail ? (
            <View
              testID={TEST_IDS.auth.successBanner}
              accessibilityLiveRegion="polite"
              style={[
                styles.successCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.successText,
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={36}
                color={colors.successText}
              />
              <Text style={[TYPOGRAPHY.title3, { color: colors.textPrimary }]}>
                ¡Cuenta creada con éxito!
              </Text>
              <Text
                style={[
                  TYPOGRAPHY.body,
                  styles.centered,
                  { color: colors.textSecondary },
                ]}
              >
                Te enviamos un enlace a {confirmationEmail}. Confirma tu correo y luego
                inicia sesión.
              </Text>
              <AccessibleButton
                label="Ir a iniciar sesión"
                onPress={() => router.replace('/(auth)/login')}
                style={styles.fullWidth}
              />
            </View>
          ) : (
            <View style={styles.form}>
              <View style={styles.field}>
                <Text
                  style={[
                    TYPOGRAPHY.footnote,
                    { color: colors.textSecondary, fontWeight: '600' },
                  ]}
                >
                  Nombre visible
                </Text>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Ej. Pía Alarcón"
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="none"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  testID={TEST_IDS.auth.displayNameInput}
                  accessibilityLabel="Nombre visible"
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
                <Text
                  style={[
                    TYPOGRAPHY.footnote,
                    { color: colors.textSecondary, fontWeight: '600' },
                  ]}
                >
                  Correo electrónico
                </Text>
                <TextInput
                  ref={emailRef}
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
                <Text
                  style={[
                    TYPOGRAPHY.footnote,
                    { color: colors.textSecondary, fontWeight: '600' },
                  ]}
                >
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
                    placeholder="6 a 72 caracteres"
                    placeholderTextColor={colors.textSecondary}
                    secureTextEntry={!showPassword}
                    autoComplete="new-password"
                    returnKeyType="next"
                    onSubmitEditing={() => confirmPasswordRef.current?.focus()}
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

              <View style={styles.field}>
                <Text
                  style={[
                    TYPOGRAPHY.footnote,
                    { color: colors.textSecondary, fontWeight: '600' },
                  ]}
                >
                  Confirmar contraseña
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
                    ref={confirmPasswordRef}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Repite tu contraseña"
                    placeholderTextColor={colors.textSecondary}
                    secureTextEntry={!showConfirmPassword}
                    autoComplete="new-password"
                    returnKeyType="done"
                    onSubmitEditing={() => {
                      void handleSubmit();
                    }}
                    testID={TEST_IDS.auth.confirmPasswordInput}
                    accessibilityLabel="Confirmar contraseña"
                    maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
                    style={[
                      styles.passwordInput,
                      INPUT_TEXT_STYLE,
                      { color: colors.textPrimary },
                    ]}
                  />
                  <Pressable
                    onPress={() => setShowConfirmPassword((prev) => !prev)}
                    testID={TEST_IDS.auth.toggleConfirmPasswordButton}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showConfirmPassword
                        ? 'Ocultar confirmación de contraseña'
                        : 'Mostrar confirmación de contraseña'
                    }
                    style={styles.eyeButton}
                  >
                    <Ionicons
                      name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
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
                label="Registrarme"
                loading={submitting}
                onPress={() => {
                  void handleSubmit();
                }}
                testID={TEST_IDS.auth.registerButton}
              />
            </View>
          )}

          <Link href="/(auth)/login" asChild>
            <Pressable
              testID={TEST_IDS.auth.goToLoginLink}
              accessibilityRole="link"
              accessibilityLabel="Volver a iniciar sesión"
              style={styles.linkButton}
            >
              <Text style={[TYPOGRAPHY.callout, { color: colors.link, fontWeight: '600' }]}>
                ¿Ya tienes cuenta? Inicia sesión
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
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxl,
    justifyContent: 'center',
    gap: SPACING.lg,
  },
  header: {
    gap: SPACING.sm,
  },
  form: {
    gap: SPACING.md,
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
  successCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm + 4,
  },
  centered: {
    textAlign: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
    marginTop: SPACING.xs,
  },
  linkButton: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
