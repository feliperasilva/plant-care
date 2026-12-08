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
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { colors, spacing, typography } from '@/theme';

import { LoginBrand } from './components/LoginBrand';
import { LoginTextField } from './components/LoginTextField';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();

      if (loadingTimeout.current !== null) {
        clearTimeout(loadingTimeout.current);
      }
    };
  }, []);

  const handleLogin = () => {
    if (loadingTimeout.current !== null) {
      return;
    }

    Keyboard.dismiss();
    setIsLoading(true);
    loadingTimeout.current = setTimeout(() => {
      loadingTimeout.current = null;
      setIsLoading(false);
      router.replace('/');
    }, 900);
  };

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.decorations}>
        <View style={styles.topLeavesTransform}>
          <Image
            accessibilityElementsHidden
            contentFit="cover"
            importantForAccessibility="no"
            source={require('@/assets/images/login/login-leaves.png')}
            style={styles.topLeavesImage}
          />
        </View>
        {!isKeyboardVisible && (
          <Image
            accessibilityElementsHidden
            contentFit="cover"
            contentPosition="bottom"
            importantForAccessibility="no"
            source={require('@/assets/images/login/login-leaves.png')}
            style={styles.bottomLeaves}
          />
        )}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(82, insets.top + 23),
              paddingBottom: Math.max(84, insets.bottom + 50),
            },
          ]}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}>
          <View style={styles.content}>
            <LoginBrand />

            <Typography style={styles.title} variant="title">
              Bem-vindo de Volta!
            </Typography>
            <Typography color="textSecondary" style={styles.supportingText} variant="bodySmall">
              Faça login para acessar suas plantas,{'\n'}cuidados e lembretes
            </Typography>

            <View style={styles.emailField}>
              <LoginTextField
                ref={emailInputRef}
                accessibilityLabel="E-mail"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                iconName={{ ios: 'envelope', android: 'mail_outline', web: 'mail_outline' }}
                keyboardType="email-address"
                onChangeText={setEmail}
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                placeholder="E-mail"
                returnKeyType="next"
                textContentType="emailAddress"
                value={email}
              />
            </View>

            <View style={styles.passwordField}>
              <LoginTextField
                ref={passwordInputRef}
                accessibilityLabel="Senha"
                autoCapitalize="none"
                autoComplete="current-password"
                autoCorrect={false}
                iconName={{ ios: 'lock', android: 'lock', web: 'lock' }}
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
                placeholder="Senha"
                returnKeyType="go"
                secureTextEntry
                textContentType="password"
                value={password}
              />
            </View>

            <View style={styles.optionsRow}>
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

            <Button
              accessibilityLabel={isLoading ? 'Entrando' : 'Entrar'}
              loading={isLoading}
              onPress={handleLogin}
              style={styles.primaryButton}
              title="Entrar"
              titleStyle={styles.buttonLabel}
            />

            <View style={styles.divider}>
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
              style={styles.googleButton}
              title="Continuar com o Google"
              titleStyle={styles.buttonLabel}
              variant="outline"
            />

            <Pressable
              accessibilityHint="O cadastro ainda não está disponível."
              accessibilityLabel="Não tem conta? Criar conta"
              accessibilityRole="link"
              accessibilityState={{ disabled: true }}
              disabled
              style={styles.signUpLink}>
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
    overflow: 'hidden',
    backgroundColor: colors.semantic.surface,
  },
  decorations: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topLeavesTransform: {
    position: 'absolute',
    top: 2,
    left: -11,
    width: 177,
    height: 173,
    transform: [{ rotate: '90deg' }],
  },
  topLeavesImage: {
    width: '100%',
    height: '100%',
    transform: [{ scaleX: -1 }],
  },
  bottomLeaves: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 199,
    height: 138,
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
    marginTop: 15,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: typography.letterSpacing.normal,
  },
  emailField: {
    marginTop: 30,
  },
  passwordField: {
    marginTop: 16,
  },
  optionsRow: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: spacing.xs,
    marginTop: 20,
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
    height: 52,
    minHeight: 52,
    marginTop: 28,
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
    marginTop: 16,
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
    height: 52,
    minHeight: 52,
    marginTop: 12,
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
    marginTop: 50,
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
