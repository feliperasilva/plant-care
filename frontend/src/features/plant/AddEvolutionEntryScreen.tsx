import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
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
  createPlantEvolutionEntry,
  getPlantEvolutionEntry,
  resolvePlantAssetUrl,
  updatePlantEvolutionEntry,
} from '@/services/plants/plantsApi';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

const MAX_DESCRIPTION_LENGTH = 2000;
const WEEKDAY_LABELS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;
const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

function formatDateBr(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildCalendarDays(year: number, month: number): (Date | null)[] {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];

  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

export function AddEvolutionEntryScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{
    plantId?: string;
    plantName?: string;
    entryId?: string;
  }>();

  const plantId = typeof params.plantId === 'string' ? params.plantId.trim() : '';
  const plantName = typeof params.plantName === 'string' ? params.plantName.trim() : '';
  const entryId = typeof params.entryId === 'string' ? params.entryId.trim() : '';
  const isEditing = entryId.length > 0;

  const [initialPhotoUrl, setInitialPhotoUrl] = useState<string | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [entryDate, setEntryDate] = useState<Date>(() => new Date());
  const [isDateModalVisible, setIsDateModalVisible] = useState(false);
  const [draftDate, setDraftDate] = useState<Date>(() => new Date());
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoadingEntry, setIsLoadingEntry] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadEntryForEdit = useCallback(async () => {
    if (!entryId) {
      setInitialPhotoUrl(null);
      setPhotoUri(null);
      setDescription('');
      setEntryDate(new Date());
      setDescriptionError(null);
      setErrorMessage(null);
      setIsLoadingEntry(false);
      return;
    }

    setIsLoadingEntry(true);
    setErrorMessage(null);
    try {
      const entry = await getPlantEvolutionEntry(entryId);
      const resolvedPhoto = resolvePlantAssetUrl(entry.photoUrl);
      setInitialPhotoUrl(resolvedPhoto);
      setPhotoUri(resolvedPhoto);
      setDescription(entry.description);
      const parsedDate = new Date(entry.entryDate);
      if (!Number.isNaN(parsedDate.getTime())) {
        setEntryDate(parsedDate);
      }
      setDescriptionError(null);
    } catch (error) {
      setErrorMessage(
        toApiError(error, 'Não foi possível carregar os dados do registro.').message
      );
    } finally {
      setIsLoadingEntry(false);
    }
  }, [entryId]);

  useFocusEffect(
    useCallback(() => {
      void loadEntryForEdit();
    }, [loadEntryForEdit])
  );

  const handleBack = () => {
    if (plantId) {
      router.navigate({ pathname: '/plant-detail', params: { id: plantId } });
      return;
    }
    router.navigate('/plants');
  };

  const handleTakePhoto = async () => {
    try {
      const result = await pickImageFromCamera([4, 3], false);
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
      const result = await pickImageFromGallery([4, 3], false);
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

  const openDatePicker = () => {
    const initial = new Date(entryDate);
    setDraftDate(initial);
    setViewYear(initial.getFullYear());
    setViewMonth(initial.getMonth());
    setIsDateModalVisible(true);
  };

  const shiftMonth = (delta: number) => {
    const shifted = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(shifted.getFullYear());
    setViewMonth(shifted.getMonth());
  };

  const selectQuickDay = (offsetDays: number) => {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    setDraftDate(target);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
  };

  const handleConfirmDate = () => {
    setEntryDate(draftDate);
    setIsDateModalVisible(false);
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    if (!plantId) {
      const message = 'Planta não identificada para vincular o registro.';
      setErrorMessage(message);
      showToast({ type: 'error', message });
      return;
    }

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      const message = 'Descreva o que mudou ou aconteceu com sua planta.';
      setDescriptionError(message);
      setErrorMessage(null);
      showToast({ type: 'error', message });
      return;
    }

    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      const message = `A descrição deve ter no máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`;
      setDescriptionError(message);
      setErrorMessage(null);
      showToast({ type: 'error', message });
      return;
    }

    Keyboard.dismiss();
    setDescriptionError(null);
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (isEditing) {
        const hasNewPhoto = Boolean(photoUri && photoUri !== initialPhotoUrl);
        const didRemovePhoto = Boolean(initialPhotoUrl && !photoUri);

        await updatePlantEvolutionEntry(entryId, {
          description: trimmedDescription,
          entryDate: entryDate.toISOString(),
          photoUri: hasNewPhoto ? photoUri : undefined,
          removePhoto: didRemovePhoto ? true : undefined,
        });

        showToast({
          type: 'success',
          message: 'Registro atualizado com sucesso.',
        });
      } else {
        await createPlantEvolutionEntry(plantId, {
          description: trimmedDescription,
          entryDate: entryDate.toISOString(),
          photoUri,
        });

        showToast({
          type: 'success',
          message: 'Registro adicionado ao diário de evolução.',
        });
      }
      handleBack();
    } catch (error) {
      const apiError = toApiError(
        error,
        isEditing
          ? 'Não foi possível atualizar o registro de evolução. Tente novamente.'
          : 'Não foi possível salvar o registro de evolução. Tente novamente.'
      );
      setErrorMessage(apiError.message);
      showToast({ type: 'error', message: apiError.message, durationMs: 4000 });
    } finally {
      setIsSubmitting(false);
    }
  };

  const calendarDays = buildCalendarDays(viewYear, viewMonth);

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
          <View style={styles.headerRow}>
            <Pressable
              accessibilityLabel="Voltar para detalhes da planta"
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
              {isEditing ? 'Editar registro' : 'Novo registro'}
            </Typography>
          </View>

          <Typography style={styles.subtitle}>
            {isEditing
              ? 'Atualize as informações deste registro de evolução.'
              : plantName
                ? `Acompanhe a evolução de ${plantName}.`
                : 'Registre o desenvolvimento da sua planta.'}
          </Typography>

          {isLoadingEntry ? (
            <View style={styles.loadingEntryRow}>
              <ActivityIndicator color={colors.semantic.actionPrimary} size="small" />
              <Typography color="textSecondary" style={styles.loadingEntryText}>
                Carregando registro...
              </Typography>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Typography style={styles.fieldLabel}>Fotografia</Typography>
                <Typography style={styles.optionalLabel}>Opcional</Typography>
              </View>

              <View style={styles.photoCard}>
                {photoUri ? (
                  <View style={styles.photoPreviewWrapper}>
                    <Image
                      accessibilityLabel="Prévia da foto de evolução"
                      contentFit="cover"
                      source={{ uri: photoUri }}
                      style={styles.photoPreview}
                    />
                    <Pressable
                      accessibilityRole="button"
                      disabled={isSubmitting}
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
                        Adicione uma foto do momento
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
                    disabled={isSubmitting}
                    onPress={() => void handleTakePhoto()}
                    style={({ pressed }) => [
                      styles.addPhotoButton,
                      pressed && styles.buttonPressed,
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
                    disabled={isSubmitting}
                    onPress={() => void handlePickFromGallery()}
                    style={({ pressed }) => [
                      styles.addPhotoButton,
                      pressed && styles.buttonPressed,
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

                <Typography style={styles.photoFormatHint}>
                  Formatos aceitos: JPG, PNG ou WEBP (máx. 10 MB).
                </Typography>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Typography style={styles.fieldLabel}>Descrição *</Typography>
              <View style={[styles.textAreaBox, Boolean(descriptionError) && styles.inputBoxError]}>
                <TextInput
                  accessibilityLabel="Descrição do registro de evolução"
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  multiline
                  numberOfLines={4}
                  onChangeText={(value) => {
                    setDescription(value);
                    setErrorMessage(null);
                    if (descriptionError) {
                      setDescriptionError(null);
                    }
                  }}
                  placeholder="Ex.: Surgiu uma folha nova e a coloração está mais vibrante."
                  placeholderTextColor={colors.semantic.textMuted}
                  selectionColor={colors.semantic.actionPrimary}
                  style={styles.textAreaInput}
                  textAlignVertical="top"
                  underlineColorAndroid="transparent"
                  value={description}
                />
              </View>
              {descriptionError ? (
                <Typography accessibilityRole="alert" style={styles.inlineErrorText}>
                  {descriptionError}
                </Typography>
              ) : null}
            </View>

            <View style={styles.fieldGroup}>
              <Typography style={styles.fieldLabel}>Data do registro</Typography>
              <Pressable
                accessibilityLabel={`Data do registro: ${formatDateBr(entryDate)}`}
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={openDatePicker}
                style={styles.dateField}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
                  size={20}
                  tintColor={colors.semantic.actionPrimary}
                />
                <Typography style={styles.dateValue}>{formatDateBr(entryDate)}</Typography>
              </Pressable>
            </View>

            <FeedbackBanner message={errorMessage} variant="error" />

            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                busy: isSubmitting,
                disabled: isSubmitting || isLoadingEntry,
              }}
              disabled={isSubmitting || isLoadingEntry}
              onPress={() => void handleSubmit()}
              style={({ pressed }) => [
                styles.submitButton,
                (pressed || isSubmitting) && styles.buttonPressed,
              ]}>
              {isSubmitting ? (
                <ActivityIndicator color={colors.semantic.textInverse} size="small" />
              ) : (
                <Typography style={styles.submitButtonText}>
                  {isEditing ? 'Salvar alterações' : 'Salvar registro'}
                </Typography>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        animationType="fade"
        onRequestClose={() => setIsDateModalVisible(false)}
        transparent
        visible={isDateModalVisible}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Typography style={styles.modalTitle}>Selecionar data</Typography>

            <View style={styles.quickDaysRow}>
              <Pressable onPress={() => selectQuickDay(0)} style={styles.quickDayChip}>
                <Typography style={styles.quickDayText}>Hoje</Typography>
              </Pressable>
              <Pressable onPress={() => selectQuickDay(-1)} style={styles.quickDayChip}>
                <Typography style={styles.quickDayText}>Ontem</Typography>
              </Pressable>
            </View>

            <View style={styles.calendarHeader}>
              <Pressable
                accessibilityLabel="Mês anterior"
                hitSlop={8}
                onPress={() => shiftMonth(-1)}
                style={styles.monthArrow}>
                <SymbolView
                  name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                  size={18}
                  tintColor={colors.semantic.actionPrimary}
                />
              </Pressable>
              <Typography style={styles.calendarMonth}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Typography>
              <Pressable
                accessibilityLabel="Próximo mês"
                hitSlop={8}
                onPress={() => shiftMonth(1)}
                style={styles.monthArrow}>
                <SymbolView
                  name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                  size={18}
                  tintColor={colors.semantic.actionPrimary}
                />
              </Pressable>
            </View>

            <View style={styles.weekdaysRow}>
              {WEEKDAY_LABELS.map((label, index) => (
                <Typography key={`${label}-${index}`} style={styles.weekdayText}>
                  {label}
                </Typography>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarDays.map((dayDate, index) => {
                if (!dayDate) {
                  return <View key={`empty-${index}`} style={styles.dayCell} />;
                }
                const selected = isSameDay(dayDate, draftDate);
                return (
                  <Pressable
                    key={dayDate.toISOString()}
                    onPress={() => setDraftDate(dayDate)}
                    style={[styles.dayCell, selected && styles.dayCellSelected]}>
                    <Typography style={[styles.dayText, selected && styles.dayTextSelected]}>
                      {dayDate.getDate()}
                    </Typography>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setIsDateModalVisible(false)}
                style={styles.modalCancelButton}>
                <Typography style={styles.modalCancelText}>Cancelar</Typography>
              </Pressable>
              <Pressable onPress={handleConfirmDate} style={styles.modalConfirmButton}>
                <Typography style={styles.modalConfirmText}>Confirmar</Typography>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginLeft: 6,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
  },
  subtitle: {
    marginTop: 8,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  loadingEntryRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingEntryText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
  },
  form: {
    marginTop: 18,
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  optionalLabel: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
  },
  photoCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.green[300],
    backgroundColor: colors.semantic.surface,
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
  },
  photoSubtitle: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
  },
  photoFormatHint: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
    lineHeight: 16,
    textAlign: 'center',
  },
  photoPreviewWrapper: {
    alignItems: 'center',
    gap: 8,
  },
  photoPreview: {
    width: '100%',
    height: 190,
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
  addPhotoButtonText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  textAreaBox: {
    minHeight: 112,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputBoxError: {
    borderColor: colors.error[500],
  },
  textAreaInput: {
    minHeight: 88,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  inlineErrorText: {
    color: colors.error[700],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  dateField: {
    minHeight: 50,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateValue: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  submitButton: {
    marginTop: 4,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  submitButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  buttonPressed: {
    opacity: 0.9,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 27, 0.4)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.semantic.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: 12,
  },
  modalTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
  },
  quickDaysRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickDayChip: {
    backgroundColor: colors.green[50],
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickDayText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthArrow: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarMonth: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  weekdaysRow: {
    flexDirection: 'row',
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.xs,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  dayCellSelected: {
    backgroundColor: colors.semantic.actionPrimary,
  },
  dayText: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
  },
  dayTextSelected: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 4,
  },
  modalCancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  modalCancelText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  modalConfirmButton: {
    backgroundColor: colors.semantic.actionPrimary,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  modalConfirmText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
});
