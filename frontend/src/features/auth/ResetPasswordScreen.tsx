import { useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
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
import { resetPasswordRequest } from '@/services/auth/authApi';
import { type AppColors, spacing, typography, useAppTheme } from '@/theme';

import {
  type ResetPasswordFieldErrors,
  validateResetPasswordForm,
} from './authValidation';
import { AuthDecorations } from './components/AuthDecorations';
import { AuthErrorBanner } from './components/AuthErrorBanner';
import { LoginBrand } from './components/LoginBrand';
import { LoginTextField } from './components/LoginTextField';

export function ResetPasswordScreen() {
  const { token: initialToken } = useLocalSearchParams<{ token?: string }>();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const usableHeight = Math.max(0, height - insets.top - insets.bottom);
  const compactness = Math.min(1, Math.max(0, (800 - usableHeight) / 160));
  const space = (reference: number, compact: number) =>
    reference + (compact - reference) * compactness;

  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { showToast } = useToast();

  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [token, setToken] = useState(typeof initialToken === 'string' ? initialToken : '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ResetPasswordFieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleReset = async () => {
    if (isLoading) {
      return;
    }

    const validation = validateResetPasswordForm({
      token,
      newPassword,
      confirmNewPassword,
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
      await resetPasswordRequest({
        token: token.trim(),
        newPassword,
        confirmNewPassword,
      });
      showToast({
        type: 'success',
        message: 'Senha redefinida com sucesso! Faça login com sua nova senha.',
        durationMs: 4000,
      });
      router.replace('/login');
    } catch (error) {
      const apiError = toApiError(
        error,
        'Não foi possível redefinir sua senha. Verifique o código e tente novamente.'
      );
      setErrorMessage(apiError.message);
      showToast({ type: 'error', message: apiError.message, durationMs: 4000 });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AuthDecorations variant="login" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              justifyContent: 'flex-start',
              paddingTop: insets.top + space(20, 12),
              paddingBottom: insets.bottom + space(40, 24),
            },
          ]}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}>
          <View style={styles.content}>
            <Pressable
              accessibilityLabel="Voltar"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => router.back()}
              style={({ pressed }) => [
                styles.backButton,
                { marginBottom: space(10, 4) },
                pressed && styles.backButtonPressed,
              ]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                size={26}
                tintColor={colors.semantic.actionPrimary}
              />
            </Pressable>

            <LoginBrand
              scale={1 - compactness * 0.14}
              style={{ marginBottom: space(20, 12) }}
            />

            <View style={[styles.accentDivider, { marginBottom: space(16, 12) }]} />

            <Typography style={styles.title} variant="title">
              Redefinir senha
            </Typography>
            <Typography
              color="textSecondary"
              style={[styles.supportingText, { marginTop: space(10, 8) }]}
              variant="bodySmall">
              Cole o código recebido no seu e-mail e escolha uma nova senha.
            </Typography>

            <View style={{ marginTop: space(24, 18), gap: space(14, 10) }}>
              <LoginTextField
                accessibilityLabel="Código de recuperação"
                autoCapitalize="none"
                autoCorrect={false}
                error={fieldErrors.token}
                iconName={{ ios: 'key', android: 'vpn_key', web: 'vpn_key' }}
                onChangeText={(value) => {
                  setToken(value);
                  if (fieldErrors.token) {
                    setFieldErrors((prev) => ({ ...prev, token: undefined }));
                  }
                  if (errorMessage) {
                    setErrorMessage(null);
                  }
                }}
                onSubmitEditing={() => passwordRef.current?.focus()}
                placeholder="Código de recuperação"
                returnKeyType="next"
                value={token}
              />

              <LoginTextField
                ref={passwordRef}
                accessibilityLabel="Nova senha"
                autoCapitalize="none"
                autoComplete="password-new"
                autoCorrect={false}
                error={fieldErrors.newPassword}
                iconName={{ ios: 'lock', android: 'lock_outline', web: 'lock_outline' }}
                onChangeText={(value) => {
                  setNewPassword(value);
                  if (fieldErrors.newPassword) {
                    setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
                  }
                  if (errorMessage) {
                    setErrorMessage(null);
                  }
                }}
                onSubmitEditing={() => confirmRef.current?.focus()}
                placeholder="Nova senha"
                returnKeyType="next"
                secureTextEntry
                textContentType="newPassword"
                value={newPassword}
              />

              <LoginTextField
                ref={confirmRef}
                accessibilityLabel="Confirmar nova senha"
                autoCapitalize="none"
                autoComplete="password-new"
                autoCorrect={false}
                error={fieldErrors.confirmNewPassword}
                iconName={{ ios: 'lock', android: 'lock_outline', web: 'lock_outline' }}
                onChangeText={(value) => {
                  setConfirmNewPassword(value);
                  if (fieldErrors.confirmNewPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmNewPassword: undefined }));
                  }
                  if (errorMessage) {
                    setErrorMessage(null);
                  }
                }}
                onSubmitEditing={() => void handleReset()}
                placeholder="Confirmar nova senha"
                returnKeyType="done"
                secureTextEntry
                textContentType="newPassword"
                value={confirmNewPassword}
              />
            </View>

            <AuthErrorBanner message={errorMessage} />

            <Button
              accessibilityLabel={isLoading ? 'Salvando senha' : 'Salvar nova senha'}
              loading={isLoading}
              onPress={() => void handleReset()}
              style={[styles.primaryButton, { marginTop: space(24, 18) }]}
              title="Salvar nova senha"
              titleStyle={styles.buttonLabel}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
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
      width: 40,
      height: 40,
      marginLeft: -8,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    backButtonPressed: {
      opacity: 0.72,
    },
    accentDivider: {
      width: 32,
      height: 3,
      borderRadius: 999,
      backgroundColor: colors.primary.accent,
    },
    title: {
      fontFamily: typography.fontFamily.semibold,
      fontSize: typography.fontSize['2xl'],
      lineHeight: 31.2,
      letterSpacing: typography.letterSpacing.tight,
      color: colors.green[800],
    },
    supportingText: {
      fontFamily: typography.fontFamily.regular,
      fontSize: typography.fontSize.md,
      lineHeight: 22,
      color: colors.semantic.textSecondary,
    },
    primaryButton: {
      minHeight: 52,
      borderRadius: 14,
      shadowColor: colors.primary.dark,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.14,
      shadowRadius: 8,
      elevation: 2,
    },
    buttonLabel: {
      fontFamily: typography.fontFamily.semibold,
      fontSize: typography.fontSize.md,
      lineHeight: 16.8,
    },
  });
