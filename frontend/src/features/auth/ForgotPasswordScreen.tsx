import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { toApiError } from '@/services/api/errors';
import { forgotPasswordRequest } from '@/services/auth/authApi';
import { type AppColors, spacing, typography, useAppTheme } from '@/theme';

import {
  type ForgotPasswordFieldErrors,
  validateForgotPasswordForm,
} from './authValidation';
import { AuthDecorations } from './components/AuthDecorations';
import { AuthErrorBanner } from './components/AuthErrorBanner';
import { LoginBrand } from './components/LoginBrand';
import { LoginTextField } from './components/LoginTextField';

export function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const usableHeight = Math.max(0, height - insets.top - insets.bottom);
  const compactness = Math.min(1, Math.max(0, (780 - usableHeight) / 140));
  const space = (reference: number, compact: number) =>
    reference + (compact - reference) * compactness;

  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ForgotPasswordFieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (isLoading) {
      return;
    }

    const validation = validateForgotPasswordForm(email);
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
      await forgotPasswordRequest(email.trim().toLowerCase());
      setIsSent(true);
      showToast({
        type: 'success',
        message: 'Se o e-mail estiver cadastrado, enviamos as instruções de recuperação.',
        durationMs: 4500,
      });
    } catch (error) {
      const apiError = toApiError(
        error,
        'Não foi possível solicitar a recuperação de senha. Tente novamente.'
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
              accessibilityLabel="Voltar para o login"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => router.replace('/login')}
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
              style={{ marginBottom: space(24, 14) }}
            />

            <View style={[styles.accentDivider, { marginBottom: space(16, 12) }]} />

            <Typography style={styles.title} variant="title">
              Recuperar senha
            </Typography>
            <Typography
              color="textSecondary"
              style={[styles.supportingText, { marginTop: space(10, 8) }]}
              variant="bodySmall">
              Informe o e-mail da sua conta para receber o código de redefinição.
            </Typography>

            <View style={{ marginTop: space(28, 20) }}>
              <LoginTextField
                accessibilityLabel="E-mail"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                error={fieldErrors.email}
                iconName={{ ios: 'envelope', android: 'mail_outline', web: 'mail_outline' }}
                keyboardType="email-address"
                onChangeText={(value) => {
                  setEmail(value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                  if (errorMessage) {
                    setErrorMessage(null);
                  }
                }}
                onSubmitEditing={() => void handleSubmit()}
                placeholder="E-mail"
                returnKeyType="send"
                textContentType="emailAddress"
                value={email}
              />
            </View>

            <AuthErrorBanner message={errorMessage} />

            {isSent ? (
              <View accessibilityRole="alert" style={styles.sentBanner}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{
                    ios: 'checkmark.circle.fill',
                    android: 'check_circle',
                    web: 'check_circle',
                  }}
                  size={20}
                  style={styles.sentIcon}
                  tintColor={colors.semantic.actionPrimary}
                />
                <View style={styles.sentContent}>
                  <Typography style={styles.sentTitle} variant="bodySmall">
                    Instruções enviadas
                  </Typography>
                  <Typography style={styles.sentText} variant="bodySmall">
                    Verifique sua caixa de entrada (e também a pasta de spam). Copie o código
                    recebido para criar uma nova senha.
                  </Typography>
                </View>
              </View>
            ) : null}

            <Button
              accessibilityLabel={isLoading ? 'Enviando' : 'Enviar instruções'}
              loading={isLoading}
              onPress={() => void handleSubmit()}
              style={[styles.primaryButton, { marginTop: space(24, 18) }]}
              title="Enviar instruções"
              titleStyle={styles.buttonLabel}
            />

            <Button
              accessibilityLabel="Já tenho o código"
              onPress={() => router.push('/reset-password' as never)}
              style={[styles.secondaryButton, { marginTop: space(12, 10) }]}
              title="Já tenho o código"
              titleStyle={styles.buttonLabel}
              variant="outline"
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
    sentBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      marginTop: spacing.md,
      padding: spacing.md,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.primary.accent,
      backgroundColor: colors.green[50],
    },
    sentIcon: {
      marginTop: 1,
    },
    sentContent: {
      flex: 1,
      gap: 4,
    },
    sentTitle: {
      fontFamily: typography.fontFamily.semibold,
      fontSize: typography.fontSize.sm,
      lineHeight: 19,
      color: colors.green[800],
    },
    sentText: {
      fontFamily: typography.fontFamily.regular,
      fontSize: typography.fontSize.sm,
      lineHeight: 20,
      color: colors.green[800],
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
    secondaryButton: {
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: colors.semantic.surfaceSecondary,
      borderColor: colors.semantic.borderStrong,
    },
    buttonLabel: {
      fontFamily: typography.fontFamily.semibold,
      fontSize: typography.fontSize.md,
      lineHeight: 16.8,
    },
  });
