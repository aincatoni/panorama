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
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccessibleButton } from '../../components/AccessibleButton';
import { TEST_IDS } from '../../constants/testIds';
import { getErrorMessage } from '../../domain/errors';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuth } from '../../hooks/useAuth';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { TYPOGRAPHY } from '../../theme/typography';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const { colors } = useAppTheme();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const handleSubmit = async () => {
    setErrorText(null);
    setSubmitting(true);
    try {
      await signUp({ displayName, email, password });
    } catch (err) {
      setErrorText(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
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

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
                Nombre visible
              </Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Ej. Pía Alarcón"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                testID={TEST_IDS.auth.displayNameInput}
                accessibilityLabel="Nombre visible"
                style={[
                  styles.input,
                  TYPOGRAPHY.body,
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
                style={[
                  styles.input,
                  TYPOGRAPHY.body,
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
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                placeholder="6 a 72 caracteres"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={() => {
                  void handleSubmit();
                }}
                testID={TEST_IDS.auth.passwordInput}
                accessibilityLabel="Contraseña"
                style={[
                  styles.input,
                  TYPOGRAPHY.body,
                  {
                    backgroundColor: colors.surface,
                    color: colors.textPrimary,
                    borderColor: colors.border,
                  },
                ]}
              />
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
    padding: SPACING.lg,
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
  linkButton: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
