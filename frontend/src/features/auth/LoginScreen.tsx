import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { toApiError } from '@/services/api/errors';
import { colors, spacing, typography } from '@/theme';

import { useAuth } from './AuthContext';
import { type LoginFieldErrors, validateLoginForm } from './authValidation';
import { AuthDecorations } from './components/AuthDecorations';
import { AuthErrorBanner } from './components/AuthErrorBanner';
import { LoginBrand } from './components/LoginBrand';
import { LoginTextField } from './components/LoginTextField';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compactness = Math.min(1, Math.max(0, (844 - height) / 104));
  const space = (reference: number, compact: number) =>
    reference + (compact - reference) * compactness;
  const { login } = useAuth();
  const { showToast } = useToast();
  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const handleLogin = async () => {
    if (isLoading) {
      return;
    }

    const validation = validateLoginForm(email, password);
    if (!validation.isValid) {
      setFieldErrors(validation.fieldErrors);
      setErrorMessage(null);
      if (validation.summaryMessage) {
        showToast({ type: 'error', message: validation.summaryMessage });
      }
      return;
    }

    Keyboard.dismiss();
    setFieldErrors({});
    setErrorMessage(null);
    setIsLoading(true);

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      });
      showToast({ type: 'success', message: 'Login realizado com sucesso.' });
      router.replace('/');
    } catch (error) {
      const apiError = toApiError(
        error,
        'Não foi possível fazer login. Verifique suas credenciais e tente novamente.'
      );
      setErrorMessage(apiError.message);
      showToast({ type: 'error', message: apiError.message, durationMs: 4000 });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AuthDecorations isKeyboardVisible={isKeyboardVisible} variant="login" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              justifyContent: compactness > 0 ? 'center' : 'flex-start',
              paddingTop: Math.max(space(82, 52), insets.top + space(23, 16)),
              paddingBottom: Math.max(space(84, 40), insets.bottom + space(50, 24)),
            },
          ]}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}>
          <View style={styles.content}>
            <LoginBrand scale={1 - compactness * 0.1} style={{ marginBottom: space(51, 32) }} />

            <Typography style={styles.title} variant="title">
              Bem-vindo de Volta!
            </Typography>
            <Typography
              color="textSecondary"
              style={[styles.supportingText, { marginTop: space(15, 12) }]}
              variant="bodySmall">
              Faça login para acessar suas plantas,{'\n'}cuidados e lembretes
            </Typography>

            <View style={{ marginTop: space(30, 24) }}>
              <LoginTextField
                ref={emailInputRef}
                accessibilityLabel="E-mail"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                error={fieldErrors.email}
                iconName={{ ios: 'envelope', android: 'mail_outline', web: 'mail_outline' }}
                keyboardType="email-address"
                onChangeText={(value) => {
                  setEmail(value);
                  setErrorMessage(null);
                  setFieldErrors((current) =>
                    current.email ? { ...current, email: undefined } : current
                  );
                }}
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                placeholder="E-mail"
                returnKeyType="next"
                textContentType="emailAddress"
                value={email}
              />
            </View>

            <View style={{ marginTop: space(16, 12) }}>
              <LoginTextField
                ref={passwordInputRef}
                accessibilityLabel="Senha"
                autoCapitalize="none"
                autoComplete="current-password"
                autoCorrect={false}
                error={fieldErrors.password}
                iconName={{ ios: 'lock', android: 'lock', web: 'lock' }}
                onChangeText={(value) => {
                  setPassword(value);
                  setErrorMessage(null);
                  setFieldErrors((current) =>
                    current.password ? { ...current, password: undefined } : current
                  );
                }}
                onSubmitEditing={handleLogin}
                placeholder="Senha"
                returnKeyType="go"
                secureTextEntry
                textContentType="password"
                value={password}
              />
            </View>

            <View style={[styles.optionsRow, { marginTop: space(20, 16) }]}>
              <View style={styles.rememberGroup}>
                <Pressable
                  accessibilityLabel="Lembrar de mim"
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: rememberMe }}
                  aria-checked={rememberMe}
                  hitSlop={12}
                  onPress={() => setRememberMe((current) => !current)}
                  style={styles.checkboxButton}>
                  <View
                    style={[
                      styles.checkbox,
                      rememberMe ? styles.checkboxChecked : styles.checkboxUnchecked,
                    ]}>
                    {rememberMe && <Typography style={styles.checkboxCheckmark}>✓</Typography>}
                  </View>
                </Pressable>
                <Typography
                  accessibilityElementsHidden
                  color="textSecondary"
                  importantForAccessibility="no"
                  style={styles.rememberLabel}
                  variant="caption">
                  Lembrar de mim
                </Typography>
              </View>

              <Pressable
                accessibilityHint="A recuperação de senha ainda não está disponível."
                accessibilityLabel="Esqueceu a senha?"
                accessibilityRole="link"
                accessibilityState={{ disabled: true }}
                disabled
                style={styles.inactiveLink}>
                <Typography style={styles.forgotPassword} variant="caption">
                  Esqueceu a senha?
                </Typography>
              </Pressable>
            </View>

            <AuthErrorBanner message={errorMessage} />

            <Button
              accessibilityLabel={isLoading ? 'Entrando' : 'Entrar'}
              loading={isLoading}
              onPress={() => void handleLogin()}
              style={[styles.primaryButton, { marginTop: space(28, 20) }]}
              title="Entrar"
              titleStyle={styles.buttonLabel}
            />

            <View style={[styles.divider, { marginTop: space(16, 14) }]}>
              <View style={styles.dividerLine} />
              <Typography color="textMuted" style={styles.dividerLabel} variant="caption">
                ou
              </Typography>
              <View style={styles.dividerLine} />
            </View>

            <Button
              accessibilityHint="O acesso com Google ainda não está disponível."
              accessibilityLabel="Continuar com o Google"
              disabled
              leadingIcon={
                <Image
                  accessibilityElementsHidden
                  contentFit="contain"
                  importantForAccessibility="no"
                  source={require('@/assets/images/login/google-icon.svg')}
                  style={styles.googleIconSlot}
                />
              }
              style={[styles.googleButton, { marginTop: space(12, 10) }]}
              title="Continuar com o Google"
              titleStyle={styles.buttonLabel}
              variant="outline"
            />

            <Pressable
              accessibilityLabel="Não tem conta? Criar conta"
              accessibilityRole="link"
              onPress={() => router.replace('/register')}
              style={[styles.signUpLink, { marginTop: space(50, 28) }]}>
              <Typography color="textSecondary" style={styles.signUpText} variant="caption">
                Não tem conta?{' '}
                <Typography color="actionPrimary" style={styles.signUpAction} variant="caption">
                  Criar conta
                </Typography>
              </Typography>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 342,
  },
  title: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: typography.letterSpacing.normal,
  },
  supportingText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: typography.letterSpacing.normal,
  },
  optionsRow: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: spacing.xs,
  },
  rememberGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkboxButton: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
  },
  checkboxChecked: {
    backgroundColor: colors.semantic.actionPrimary,
  },
  checkboxUnchecked: {
    borderWidth: 1.5,
    borderColor: colors.semantic.borderStrong,
    backgroundColor: colors.semantic.surface,
  },
  checkboxCheckmark: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
    lineHeight: typography.fontSize.xs,
    textAlign: 'center',
  },
  rememberLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    letterSpacing: typography.letterSpacing.normal,
  },
  inactiveLink: {
    minHeight: 20,
    justifyContent: 'center',
  },
  forgotPassword: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
    letterSpacing: typography.letterSpacing.normal,
  },
  primaryButton: {
    width: '100%',
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 0,
    borderRadius: 14,
  },
  buttonLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
    letterSpacing: typography.letterSpacing.normal,
  },
  divider: {
    width: '82%',
    maxWidth: 279,
    height: 18,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.semantic.border,
  },
  dividerLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    letterSpacing: typography.letterSpacing.normal,
  },
  googleButton: {
    width: '100%',
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: colors.semantic.borderStrong,
    borderRadius: 14,
    opacity: 1,
  },
  googleIconSlot: {
    width: 16,
    height: 16,
    marginRight: 2,
  },
  signUpLink: {
    minHeight: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  signUpText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    letterSpacing: typography.letterSpacing.normal,
    textAlign: 'center',
  },
  signUpAction: {
    fontFamily: typography.fontFamily.regular,
    letterSpacing: typography.letterSpacing.normal,
  },
});
