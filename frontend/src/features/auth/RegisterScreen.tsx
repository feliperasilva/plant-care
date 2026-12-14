import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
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
import { type RegisterFieldErrors, validateRegisterForm } from './authValidation';
import { AuthDecorations } from './components/AuthDecorations';
import { AuthErrorBanner } from './components/AuthErrorBanner';
import { LoginBrand } from './components/LoginBrand';
import { LoginTextField } from './components/LoginTextField';

export function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compactness = Math.min(1, Math.max(0, (844 - height) / 104));
  const space = (reference: number, compact: number) =>
    reference + (compact - reference) * compactness;
  const { registerClient } = useAuth();
  const { showToast } = useToast();
  const nameInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmationInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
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

  const handleRegister = async () => {
    if (isLoading) {
      return;
    }

    const validation = validateRegisterForm({
      name: fullName,
      email,
      password,
      confirmPassword: passwordConfirmation,
    });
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
      await registerClient({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword: passwordConfirmation,
      });
      showToast({ type: 'success', message: 'Cadastro concluído com sucesso.' });
      router.replace('/');
    } catch (error) {
      const apiError = toApiError(
        error,
        'Não foi possível concluir o cadastro. Verifique os dados e tente novamente.'
      );
      setErrorMessage(apiError.message);
      showToast({ type: 'error', message: apiError.message, durationMs: 4000 });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AuthDecorations isKeyboardVisible={isKeyboardVisible} variant="register" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              justifyContent: compactness > 0 ? 'center' : 'flex-start',
              paddingTop: Math.max(space(20, 8), insets.top + space(2, 6)),
              paddingBottom: Math.max(space(38, 12), insets.bottom + 8),
            },
          ]}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}>
          <View style={styles.content}>
            <Pressable
              accessibilityLabel="Voltar ao Login"
              accessibilityRole="button"
              onPress={() => router.replace('/login')}
              style={[styles.backButton, { marginBottom: space(6, 2) }]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }}
                size={44}
                tintColor={colors.semantic.actionPrimary}
              />
            </Pressable>

            <LoginBrand
              scale={1 - compactness * 0.12}
              style={{ marginBottom: space(43, 18) }}
            />

            <Typography style={styles.title} variant="title">
              Criar conta
            </Typography>
            <Typography
              color="textSecondary"
              style={[styles.supportingText, { marginTop: space(15, 10) }]}
              variant="bodySmall">
              Crie sua conta para começar a cuidar das suas plantas.
            </Typography>

            <View style={{ gap: space(12, 8), marginTop: space(24, 16) }}>
              <LoginTextField
                ref={nameInputRef}
                accessibilityLabel="Nome completo"
                autoCapitalize="words"
                autoComplete="name"
                autoCorrect={false}
                contentPaddingHorizontal={15}
                error={fieldErrors.name}
                iconName={{ ios: 'person', android: 'person', web: 'person' }}
                onChangeText={(value) => {
                  setFullName(value);
                  setErrorMessage(null);
                  setFieldErrors((current) =>
                    current.name ? { ...current, name: undefined } : current
                  );
                }}
                onSubmitEditing={() => emailInputRef.current?.focus()}
                placeholder="Nome completo"
                returnKeyType="next"
                textContentType="name"
                value={fullName}
              />
              <LoginTextField
                ref={emailInputRef}
                accessibilityLabel="E-mail"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                contentPaddingHorizontal={15}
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
              <LoginTextField
                ref={passwordInputRef}
                accessibilityLabel="Senha"
                autoCapitalize="none"
                autoComplete="new-password"
                autoCorrect={false}
                contentPaddingHorizontal={15}
                error={fieldErrors.password}
                iconName={{ ios: 'lock', android: 'lock', web: 'lock' }}
                onChangeText={(value) => {
                  setPassword(value);
                  setErrorMessage(null);
                  setFieldErrors((current) =>
                    current.password ? { ...current, password: undefined } : current
                  );
                }}
                onSubmitEditing={() => confirmationInputRef.current?.focus()}
                placeholder="Senha"
                returnKeyType="next"
                secureTextEntry
                textContentType="newPassword"
                value={password}
              />
              <LoginTextField
                ref={confirmationInputRef}
                accessibilityLabel="Confirmar senha"
                autoCapitalize="none"
                autoComplete="new-password"
                autoCorrect={false}
                contentPaddingHorizontal={15}
                error={fieldErrors.confirmPassword}
                iconName={{ ios: 'lock', android: 'lock', web: 'lock' }}
                onChangeText={(value) => {
                  setPasswordConfirmation(value);
                  setErrorMessage(null);
                  setFieldErrors((current) =>
                    current.confirmPassword ? { ...current, confirmPassword: undefined } : current
                  );
                }}
                onSubmitEditing={() => void handleRegister()}
                placeholder="Confirmar senha"
                returnKeyType="done"
                secureTextEntry
                textContentType="newPassword"
                value={passwordConfirmation}
              />
            </View>

            <AuthErrorBanner message={errorMessage} />

            <Button
              accessibilityLabel={isLoading ? 'Criando conta' : 'Criar conta'}
              loading={isLoading}
              onPress={() => void handleRegister()}
              style={[styles.primaryButton, { marginTop: space(24, 16) }]}
              title="Criar conta"
              titleStyle={styles.buttonLabel}
            />

            <View style={[styles.divider, { marginTop: space(24, 16) }]}>
              <View style={styles.dividerLine} />
              <Typography color="textMuted" style={styles.dividerLabel} variant="caption">
                ou
              </Typography>
              <View style={styles.dividerLine} />
            </View>

            <Button
              accessibilityHint="A autenticação com Google ainda não está disponível."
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
              style={[styles.googleButton, { marginTop: space(14, 10) }]}
              title="Continuar com o Google"
              titleStyle={styles.buttonLabel}
              variant="outline"
            />

            <Pressable
              accessibilityLabel="Já tem uma conta? Entrar"
              accessibilityRole="link"
              hitSlop={{ top: 13, bottom: 13 }}
              onPress={() => router.replace('/login')}
              style={[styles.loginLink, { marginTop: space(32, 18) }]}>
              <Typography color="textSecondary" style={styles.loginLinkText} variant="caption">
                Já tem uma conta?{' '}
                <Typography color="actionPrimary" style={styles.loginLinkAction} variant="caption">
                  Entrar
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
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    marginLeft: -8,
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
    height: 1.5,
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
  loginLink: {
    minHeight: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  loginLinkText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    letterSpacing: typography.letterSpacing.normal,
    textAlign: 'center',
  },
  loginLinkAction: {
    fontFamily: typography.fontFamily.regular,
    letterSpacing: typography.letterSpacing.normal,
  },
});
