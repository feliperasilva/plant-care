import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  ActivityIndicator,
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

import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { toApiError } from '@/services/api/errors';
import { pickImageFromCamera, pickImageFromGallery } from '@/services/media/imagePicker';
import {
  getProfileDetails,
  updateProfile,
  updateProfilePreferences,
  type TemperatureUnit,
} from '@/services/profile/profileApi';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import {
  hydrateLocalProfileAvatarUri,
  setLocalProfileAvatarUri,
  useLocalProfileAvatarUri,
} from './profilePhotoStore';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EditProfileScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { user, refreshProfile } = useAuth();
  const storedLocalAvatar = useLocalProfileAvatarUri();

  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [name, setName] = useState(
    user?.clientProfile?.name ?? user?.florist?.name ?? ''
  );
  const [email, setEmail] = useState(user?.email ?? '');
  const [avatarUri, setAvatarUri] = useState<string | null>(
    storedLocalAvatar !== undefined
      ? storedLocalAvatar
      : (user?.clientProfile?.avatarUrl ?? null)
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [temperatureUnit, setTemperatureUnit] = useState<TemperatureUnit>('CELSIUS');

  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadDetails = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [details, hydratedAvatar] = await Promise.all([
        getProfileDetails(),
        hydrateLocalProfileAvatarUri(),
      ]);
      setName(details.name);
      setEmail(details.email);
      setAvatarUri(hydratedAvatar !== undefined ? hydratedAvatar : details.avatarUrl);
      setNotificationsEnabled(details.preferences.notificationsEnabled);
      setLocationEnabled(details.preferences.locationEnabled);
      setTemperatureUnit(details.preferences.temperatureUnit);
    } catch (error) {
      setErrorMessage(
        toApiError(error, 'Não foi possível carregar os dados do perfil.').message
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadDetails();
    }, [loadDetails])
  );

  const handleBack = () => {
    router.navigate('/profile');
  };

  const handleTakePhoto = async () => {
    try {
      const result = await pickImageFromCamera([1, 1]);
      if (result.permissionDenied) {
        showToast({
          type: 'error',
          message: 'Permita o acesso à câmera nas configurações para tirar uma foto.',
        });
        return;
      }
      if (!result.canceled && result.uri) {
        setAvatarUri(result.uri);
      }
    } catch {
      showToast({
        type: 'error',
        message: 'Não foi possível abrir a câmera neste dispositivo.',
      });
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const result = await pickImageFromGallery([1, 1]);
      if (result.permissionDenied) {
        showToast({
          type: 'error',
          message: 'Permita o acesso à galeria nas configurações para escolher uma foto.',
        });
        return;
      }
      if (!result.canceled && result.uri) {
        setAvatarUri(result.uri);
      }
    } catch {
      showToast({
        type: 'error',
        message: 'Não foi possível abrir a galeria neste dispositivo.',
      });
    }
  };

  const handleSave = async () => {
    if (isSubmitting || isLoading) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    let hasFieldError = false;

    if (trimmedName.length < 2) {
      setNameError('Informe seu nome completo (mínimo de 2 caracteres).');
      hasFieldError = true;
    } else {
      setNameError(null);
    }

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Digite um e-mail válido, como nome@exemplo.com.');
      hasFieldError = true;
    } else {
      setEmailError(null);
    }

    if (hasFieldError) {
      showToast({ type: 'error', message: 'Revise os campos destacados antes de salvar.' });
      return;
    }

    Keyboard.dismiss();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await Promise.all([
        updateProfile({
          name: trimmedName,
          email: trimmedEmail,
          ...(avatarUri === null ? { avatarUrl: null } : {}),
        }),
        updateProfilePreferences({
          notificationsEnabled,
          locationEnabled,
          temperatureUnit,
        }),
      ]);

      let avatarPersistFailed = false;
      try {
        await setLocalProfileAvatarUri(avatarUri);
      } catch {
        avatarPersistFailed = true;
      }

      await refreshProfile();
      showToast(
        avatarPersistFailed
          ? {
              type: 'info',
              message: 'Perfil atualizado, mas não foi possível salvar a foto localmente.',
              durationMs: 4500,
            }
          : { type: 'success', message: 'Perfil atualizado com sucesso.' }
      );
      handleBack();
    } catch (error) {
      const apiError = toApiError(error, 'Não foi possível atualizar o perfil.');
      setErrorMessage(apiError.message);
      showToast({ type: 'error', message: apiError.message, durationMs: 4000 });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}>
        <ScrollView
          bounces={false}
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: Math.max(44, insets.top),
              paddingBottom: Math.max(24, insets.bottom + 16),
            },
          ]}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.innerContainer}>
            <View style={styles.headerRow}>
              <Pressable
                accessibilityLabel="Voltar para Meu perfil"
                accessibilityRole="button"
                hitSlop={8}
                onPress={handleBack}
                style={styles.backButton}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                  size={20}
                  tintColor={colors.semantic.actionPrimary}
                />
              </Pressable>
              <Typography accessibilityRole="header" style={styles.title}>
                Editar perfil
              </Typography>
            </View>

            <Typography style={styles.subtitle}>
              Atualize seus dados pessoais e preferências do aplicativo.
            </Typography>

            <View style={styles.avatarSection}>
              {avatarUri ? (
                <Image
                  accessibilityLabel="Foto de perfil"
                  contentFit="cover"
                  contentPosition={{ top: '25%', left: '50%' }}
                  source={{ uri: avatarUri }}
                  style={styles.avatarPreview}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={{ ios: 'person.fill', android: 'person', web: 'person' }}
                    size={36}
                    tintColor={colors.semantic.actionPrimary}
                  />
                </View>
              )}

              <View style={styles.photoActionsRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleTakePhoto()}
                  style={({ pressed }) => [
                    styles.photoActionButton,
                    pressed && styles.pressed,
                  ]}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
                    size={16}
                    tintColor={colors.semantic.actionPrimary}
                  />
                  <Typography style={styles.photoActionText}>Tirar foto</Typography>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handlePickFromGallery()}
                  style={({ pressed }) => [
                    styles.photoActionButton,
                    pressed && styles.pressed,
                  ]}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={{ ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' }}
                    size={16}
                    tintColor={colors.semantic.actionPrimary}
                  />
                  <Typography style={styles.photoActionText}>Galeria</Typography>
                </Pressable>
              </View>

              <Typography style={styles.photoFormatHint}>
                Formatos aceitos: JPG, PNG ou WEBP.
              </Typography>

              {avatarUri ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setAvatarUri(null)}
                  style={styles.clearAvatarButton}>
                  <Typography style={styles.clearAvatarText}>Remover foto</Typography>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Typography style={styles.fieldLabel}>Nome completo *</Typography>
                <View style={[styles.inputBox, Boolean(nameError) && styles.inputBoxError]}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={{ ios: 'person', android: 'person', web: 'person' }}
                    size={20}
                    tintColor={colors.semantic.actionPrimary}
                  />
                  <TextInput
                    accessibilityLabel="Nome completo"
                    autoCapitalize="words"
                    onChangeText={(value) => {
                      setName(value);
                      setErrorMessage(null);
                      if (nameError) {
                        setNameError(null);
                      }
                    }}
                    onSubmitEditing={() => emailInputRef.current?.focus()}
                    placeholder="Seu nome completo"
                    placeholderTextColor={colors.semantic.textMuted}
                    returnKeyType="next"
                    selectionColor={colors.semantic.actionPrimary}
                    style={styles.textInput}
                    underlineColorAndroid="transparent"
                    value={name}
                  />
                </View>
                {nameError ? (
                  <Typography accessibilityRole="alert" style={styles.inlineErrorText}>
                    {nameError}
                  </Typography>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Typography style={styles.fieldLabel}>E-mail *</Typography>
                <View style={[styles.inputBox, Boolean(emailError) && styles.inputBoxError]}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={{ ios: 'envelope', android: 'mail_outline', web: 'mail_outline' }}
                    size={20}
                    tintColor={colors.semantic.actionPrimary}
                  />
                  <TextInput
                    ref={emailInputRef}
                    accessibilityLabel="E-mail"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    onChangeText={(value) => {
                      setEmail(value);
                      setErrorMessage(null);
                      if (emailError) {
                        setEmailError(null);
                      }
                    }}
                    placeholder="seu@email.com"
                    placeholderTextColor={colors.semantic.textMuted}
                    returnKeyType="done"
                    selectionColor={colors.semantic.actionPrimary}
                    style={styles.textInput}
                    underlineColorAndroid="transparent"
                    value={email}
                  />
                </View>
                {emailError ? (
                  <Typography accessibilityRole="alert" style={styles.inlineErrorText}>
                    {emailError}
                  </Typography>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Typography style={styles.fieldLabel}>Preferências</Typography>
                <View style={styles.preferencesCard}>
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityState={{ checked: notificationsEnabled }}
                    onPress={() => setNotificationsEnabled((current) => !current)}
                    style={[styles.prefRow, styles.rowDivider]}>
                    <Typography style={styles.prefLabel}>Receber notificações</Typography>
                    <View
                      style={[
                        styles.switchTrack,
                        notificationsEnabled ? styles.switchTrackOn : styles.switchTrackOff,
                      ]}>
                      <View style={styles.switchThumb} />
                    </View>
                  </Pressable>

                  <Pressable
                    accessibilityRole="switch"
                    accessibilityState={{ checked: locationEnabled }}
                    onPress={() => setLocationEnabled((current) => !current)}
                    style={[styles.prefRow, styles.rowDivider]}>
                    <Typography style={styles.prefLabel}>Usar localização</Typography>
                    <View
                      style={[
                        styles.switchTrack,
                        locationEnabled ? styles.switchTrackOn : styles.switchTrackOff,
                      ]}>
                      <View style={styles.switchThumb} />
                    </View>
                  </Pressable>

                  <View style={styles.tempRow}>
                    <Typography style={styles.prefLabel}>Unidade de temperatura</Typography>
                    <View style={styles.unitChips}>
                      {(['CELSIUS', 'FAHRENHEIT'] as const).map((unit) => {
                        const isSelected = temperatureUnit === unit;
                        return (
                          <Pressable
                            key={unit}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: isSelected }}
                            onPress={() => setTemperatureUnit(unit)}
                            style={[
                              styles.unitChip,
                              isSelected && styles.unitChipSelected,
                            ]}>
                            <Typography
                              style={[
                                styles.unitChipText,
                                isSelected && styles.unitChipTextSelected,
                              ]}>
                              {unit === 'CELSIUS' ? '°C' : '°F'}
                            </Typography>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              </View>

              <FeedbackBanner message={errorMessage} variant="error" />

              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  busy: isSubmitting || isLoading,
                  disabled: isSubmitting || isLoading,
                }}
                disabled={isSubmitting || isLoading}
                onPress={() => void handleSave()}
                style={({ pressed }) => [
                  styles.submitButton,
                  (pressed || isSubmitting || isLoading) && styles.submitButtonPressed,
                ]}>
                {isSubmitting || isLoading ? (
                  <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                ) : (
                  <Typography style={styles.submitButtonText}>Salvar alterações</Typography>
                )}
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={handleBack}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                <Typography style={styles.cancelButtonText}>Cancelar</Typography>
              </Pressable>
            </View>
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
  content: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 640,
  },
  headerRow: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 36,
    height: 40,
    marginLeft: -8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginLeft: 6,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: 0,
  },
  subtitle: {
    marginTop: 8,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  avatarSection: {
    marginTop: 20,
    alignItems: 'center',
    gap: 12,
  },
  avatarPreview: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.green[100],
  },
  avatarFallback: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.green[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoFormatHint: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
    lineHeight: 16,
    textAlign: 'center',
  },
  photoActionButton: {
    minHeight: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.actionSecondary,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  photoActionText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  clearAvatarButton: {
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  clearAvatarText: {
    color: colors.error[700],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  form: {
    marginTop: 18,
    gap: 16,
  },
  fieldGroup: {
    width: '100%',
  },
  fieldLabel: {
    minHeight: 20,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
  },
  inputBox: {
    marginTop: 8,
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inputBoxError: {
    borderColor: colors.error[500],
  },
  textInput: {
    flex: 1,
    paddingVertical: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  inlineErrorText: {
    marginTop: 6,
    marginLeft: spacing.xs,
    color: colors.error[700],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
  },
  preferencesCard: {
    marginTop: 8,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: spacing.md,
  },
  prefRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  tempRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  prefLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: radius.full,
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'flex-end',
  },
  switchTrackOff: {
    backgroundColor: colors.neutral.gray300,
    alignItems: 'flex-start',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  unitChips: {
    flexDirection: 'row',
    gap: 8,
  },
  unitChip: {
    minWidth: 48,
    minHeight: 36,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  unitChipSelected: {
    borderWidth: 1.5,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  unitChipText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  unitChipTextSelected: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
  submitButton: {
    marginTop: 8,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  submitButtonPressed: {
    opacity: 0.9,
  },
  submitButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
  },
  cancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
  },
});
