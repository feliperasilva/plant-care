import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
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
import { toApiError } from '@/services/api/errors';
import { pickImageFromCamera, pickImageFromGallery } from '@/services/media/imagePicker';
import {
  createPlant,
  getPlant,
  updatePlant,
  type PlantEnvironment,
} from '@/services/plants/plantsApi';
import { colors, radius, spacing, typography } from '@/theme';

import { hydrateLocalPlantPhotos, setLocalPlantPhoto } from './plantPhotoStore';

const MAX_PLANT_NAME_LENGTH = 120;
const MAX_LOCATION_LENGTH = 120;
const MAX_NOTES_LENGTH = 2000;

interface EnvironmentOption {
  id: PlantEnvironment;
  label: string;
  icon: {
    ios: 'house' | 'sun.max' | 'leaf';
    android: 'home' | 'wb_sunny' | 'eco';
    web: 'home' | 'wb_sunny' | 'eco';
  };
}

const ENVIRONMENT_OPTIONS: readonly EnvironmentOption[] = [
  {
    id: 'INDOOR',
    label: 'Interno',
    icon: { ios: 'house', android: 'home', web: 'home' },
  },
  {
    id: 'OUTDOOR',
    label: 'Externo',
    icon: { ios: 'sun.max', android: 'wb_sunny', web: 'wb_sunny' },
  },
  {
    id: 'BOTH',
    label: 'Ambos',
    icon: { ios: 'leaf', android: 'eco', web: 'eco' },
  },
];

export function AddPlantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ id?: string }>();
  const editingPlantId = typeof params.id === 'string' && params.id.trim() ? params.id : null;
  const isEditing = editingPlantId !== null;

  const locationInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const notesInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [environment, setEnvironment] = useState<PlantEnvironment>('INDOOR');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoadingPlant, setIsLoadingPlant] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPlantForEdit = useCallback(async () => {
    if (!editingPlantId) {
      setName('');
      setLocation('');
      setEnvironment('INDOOR');
      setNotes('');
      setPhotoUri(null);
      setNameError(null);
      setErrorMessage(null);
      setIsLoadingPlant(false);
      return;
    }

    setIsLoadingPlant(true);
    setErrorMessage(null);

    try {
      const [plant, localPhotos] = await Promise.all([
        getPlant(editingPlantId),
        hydrateLocalPlantPhotos(),
      ]);
      setName(plant.name);
      setLocation(plant.location ?? '');
      setEnvironment(plant.environment);
      setNotes(plant.notes ?? '');
      setPhotoUri(localPhotos[editingPlantId] ?? plant.photoUrl ?? null);
      setNameError(null);
    } catch (error) {
      setErrorMessage(
        toApiError(error, 'Não foi possível carregar os dados da planta.').message
      );
    } finally {
      setIsLoadingPlant(false);
    }
  }, [editingPlantId]);

  useFocusEffect(
    useCallback(() => {
      void loadPlantForEdit();
    }, [loadPlantForEdit])
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  const handleTakePhoto = async () => {
    try {
      const result = await pickImageFromCamera([4, 3]);
      if (result.permissionDenied) {
        showToast({
          type: 'error',
          message: 'Permita o acesso à câmera nas configurações para tirar uma foto.',
        });
        return;
      }
      if (!result.canceled && result.uri) {
        setPhotoUri(result.uri);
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
      const result = await pickImageFromGallery([4, 3]);
      if (result.permissionDenied) {
        showToast({
          type: 'error',
          message: 'Permita o acesso à galeria nas configurações para escolher uma foto.',
        });
        return;
      }
      if (!result.canceled && result.uri) {
        setPhotoUri(result.uri);
      }
    } catch {
      showToast({
        type: 'error',
        message: 'Não foi possível abrir a galeria neste dispositivo.',
      });
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      const message = 'Informe o nome da planta para continuar.';
      setNameError(message);
      setErrorMessage(null);
      showToast({ type: 'error', message });
      return;
    }

    if (trimmedName.length > MAX_PLANT_NAME_LENGTH) {
      const message = `O nome da planta deve ter no máximo ${MAX_PLANT_NAME_LENGTH} caracteres.`;
      setNameError(message);
      setErrorMessage(null);
      showToast({ type: 'error', message });
      return;
    }

    Keyboard.dismiss();
    setNameError(null);
    setErrorMessage(null);
    setIsSubmitting(true);

    const trimmedLocation = location.trim();
    const trimmedNotes = notes.trim();

    try {
      if (editingPlantId) {
        await updatePlant(editingPlantId, {
          name: trimmedName,
          location: trimmedLocation.length > 0 ? trimmedLocation : null,
          environment,
          notes: trimmedNotes.length > 0 ? trimmedNotes : null,
        });
        await setLocalPlantPhoto(editingPlantId, photoUri);

        showToast({ type: 'success', message: 'Planta atualizada com sucesso.' });
        router.replace({ pathname: '/plant-detail', params: { id: editingPlantId } });
      } else {
        const created = await createPlant({
          name: trimmedName,
          location: trimmedLocation.length > 0 ? trimmedLocation : null,
          environment,
          notes: trimmedNotes.length > 0 ? trimmedNotes : null,
        });
        await setLocalPlantPhoto(created.id, photoUri);

        showToast({ type: 'success', message: 'Planta cadastrada com sucesso.' });
        router.replace('/');
      }
    } catch (error) {
      const apiError = toApiError(
        error,
        editingPlantId
          ? 'Não foi possível atualizar a planta. Tente novamente.'
          : 'Não foi possível cadastrar a planta. Tente novamente.'
      );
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
              paddingBottom: Math.max(20, insets.bottom + 12),
            },
          ]}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <Pressable
              accessibilityLabel="Voltar para a Home"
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
              {isEditing ? 'Editar planta' : 'Adicionar planta'}
            </Typography>
          </View>

          <Typography style={styles.subtitle}>
            {isEditing
              ? 'Atualize as informações da sua planta.'
              : 'Vamos conhecer sua nova planta?'}
          </Typography>

          <View style={styles.form}>
            <View style={styles.aiSection}>
              <View style={styles.aiRow}>
                <View style={styles.aiBadge}>
                  <Typography style={styles.aiBadgeText}>Identificação por IA</Typography>
                </View>
                <Typography style={styles.optionalLabel}>Opcional</Typography>
              </View>

              <View style={styles.photoCard}>
                {photoUri ? (
                  <View style={styles.photoPreviewWrapper}>
                    <Image
                      accessibilityLabel="Foto selecionada da planta"
                      contentFit="cover"
                      source={{ uri: photoUri }}
                      style={styles.photoPreview}
                    />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setPhotoUri(null)}
                      style={styles.removePhotoLink}>
                      <Typography style={styles.removePhotoText}>Remover foto</Typography>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.photoCardHeader}>
                    <View style={styles.cameraIconBox}>
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
                        size={22}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </View>
                    <View style={styles.photoTextColumn}>
                      <Typography style={styles.photoTitle}>
                        Adicione uma foto da sua planta
                      </Typography>
                      <Typography style={styles.photoSubtitle}>
                        Tire uma foto ou escolha uma imagem da galeria
                      </Typography>
                    </View>
                  </View>
                )}

                <View style={styles.photoButtonsRow}>
                  <Pressable
                    accessibilityLabel="Tirar foto"
                    accessibilityRole="button"
                    onPress={() => void handleTakePhoto()}
                    style={({ pressed }) => [
                      styles.addPhotoButton,
                      pressed && styles.addPhotoButtonPressed,
                    ]}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
                      size={16}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <Typography style={styles.addPhotoButtonText}>Tirar foto</Typography>
                  </Pressable>

                  <Pressable
                    accessibilityLabel="Escolher da galeria"
                    accessibilityRole="button"
                    onPress={() => void handlePickFromGallery()}
                    style={({ pressed }) => [
                      styles.addPhotoButton,
                      pressed && styles.addPhotoButtonPressed,
                    ]}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{
                        ios: 'photo.on.rectangle',
                        android: 'photo_library',
                        web: 'photo_library',
                      }}
                      size={16}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <Typography style={styles.addPhotoButtonText}>Galeria</Typography>
                  </Pressable>
                </View>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Typography style={styles.fieldLabel}>Nome da planta *</Typography>
              <View style={[styles.inputBox, Boolean(nameError) && styles.inputBoxError]}>
                <TextInput
                  accessibilityLabel="Nome da planta"
                  autoCapitalize="sentences"
                  maxLength={MAX_PLANT_NAME_LENGTH}
                  onChangeText={(value) => {
                    setName(value);
                    setErrorMessage(null);
                    if (nameError) {
                      setNameError(null);
                    }
                  }}
                  onSubmitEditing={() => locationInputRef.current?.focus()}
                  placeholder="Ex.: Costela-de-adão"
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
              ) : (
                <Typography style={styles.helperText}>
                  Você poderá editar esse nome depois.
                </Typography>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Typography style={styles.fieldLabel}>Onde sua planta fica?</Typography>
                <Typography style={styles.optionalLabel}>Opcional</Typography>
              </View>
              <View style={styles.inputBoxWithIcon}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
                  size={20}
                  tintColor={colors.semantic.actionPrimary}
                />
                <TextInput
                  ref={locationInputRef}
                  accessibilityLabel="Onde sua planta fica?"
                  autoCapitalize="sentences"
                  maxLength={MAX_LOCATION_LENGTH}
                  onChangeText={(value) => {
                    setLocation(value);
                    setErrorMessage(null);
                  }}
                  onSubmitEditing={() => notesInputRef.current?.focus()}
                  placeholder="Ex.: Sala de estar, perto da janela"
                  placeholderTextColor={colors.semantic.textMuted}
                  returnKeyType="next"
                  selectionColor={colors.semantic.actionPrimary}
                  style={styles.textInput}
                  underlineColorAndroid="transparent"
                  value={location}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Typography style={styles.fieldLabel}>Em qual ambiente ela fica?</Typography>
              <View style={styles.environmentRow}>
                {ENVIRONMENT_OPTIONS.map((option) => {
                  const isSelected = environment === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                      onPress={() => setEnvironment(option.id)}
                      style={[
                        styles.environmentChip,
                        isSelected && styles.environmentChipSelected,
                      ]}>
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={option.icon}
                        size={18}
                        tintColor={
                          isSelected ? colors.semantic.actionPrimary : colors.semantic.textSecondary
                        }
                      />
                      <Typography
                        style={[
                          styles.environmentLabel,
                          isSelected && styles.environmentLabelSelected,
                        ]}>
                        {option.label}
                      </Typography>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Typography style={styles.fieldLabel}>Observações</Typography>
                <Typography style={styles.optionalLabel}>Opcional</Typography>
              </View>
              <View style={styles.textAreaBox}>
                <TextInput
                  ref={notesInputRef}
                  accessibilityLabel="Observações"
                  maxLength={MAX_NOTES_LENGTH}
                  multiline
                  numberOfLines={4}
                  onChangeText={(value) => {
                    setNotes(value);
                    setErrorMessage(null);
                  }}
                  placeholder="Conte algo sobre sua planta..."
                  placeholderTextColor={colors.semantic.textMuted}
                  selectionColor={colors.semantic.actionPrimary}
                  style={styles.textAreaInput}
                  textAlignVertical="top"
                  underlineColorAndroid="transparent"
                  value={notes}
                />
              </View>
            </View>

            <FeedbackBanner message={errorMessage} variant="error" />

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: isSubmitting || isLoadingPlant, disabled: isSubmitting || isLoadingPlant }}
              disabled={isSubmitting || isLoadingPlant}
              onPress={() => void handleSubmit()}
              style={({ pressed }) => [
                styles.submitButton,
                (pressed || isSubmitting || isLoadingPlant) && styles.submitButtonPressed,
              ]}>
              {isSubmitting || isLoadingPlant ? (
                <ActivityIndicator color={colors.semantic.textInverse} size="small" />
              ) : (
                <Typography style={styles.submitButtonText}>
                  {isEditing ? 'Salvar alterações' : 'Cadastrar planta'}
                </Typography>
              )}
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
  content: {
    paddingHorizontal: spacing.lg,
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
    letterSpacing: 0,
  },
  form: {
    marginTop: 16,
    width: '100%',
    gap: 16,
  },
  aiSection: {
    width: '100%',
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiBadge: {
    backgroundColor: colors.semantic.actionSecondary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  aiBadgeText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  optionalLabel: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  photoCard: {
    marginTop: 10,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.green[300],
    backgroundColor: '#FFFFFF',
    gap: 14,
  },
  photoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cameraIconBox: {
    width: 46,
    height: 46,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoTextColumn: {
    flex: 1,
    gap: 2,
  },
  photoTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
    letterSpacing: 0,
  },
  photoSubtitle: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    letterSpacing: 0,
  },
  photoPreviewWrapper: {
    alignItems: 'center',
    gap: 8,
  },
  photoPreview: {
    width: '100%',
    height: 160,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
  },
  removePhotoLink: {
    paddingVertical: 2,
  },
  removePhotoText: {
    color: colors.error[700],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  photoButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  addPhotoButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
  },
  addPhotoButtonPressed: {
    opacity: 0.85,
  },
  addPhotoButtonText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  fieldGroup: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    minHeight: 20,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
    letterSpacing: 0,
  },
  inputBox: {
    marginTop: 8,
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  inputBoxError: {
    borderColor: colors.error[500],
  },
  inputBoxWithIcon: {
    marginTop: 8,
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textInput: {
    flex: 1,
    paddingVertical: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
  },
  helperText: {
    marginTop: 6,
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  inlineErrorText: {
    marginTop: 6,
    marginLeft: spacing.xs,
    color: colors.error[700],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
  },
  environmentRow: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 10,
  },
  environmentChip: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  environmentChipSelected: {
    borderWidth: 1.5,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  environmentLabel: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 18,
    letterSpacing: 0,
  },
  environmentLabelSelected: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
  textAreaBox: {
    marginTop: 8,
    minHeight: 96,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  textAreaInput: {
    minHeight: 72,
    paddingVertical: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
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
    letterSpacing: 0,
  },
});
