import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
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
import { toApiError } from '@/services/api/errors';
import { pickImageFromCamera, pickImageFromGallery } from '@/services/media/imagePicker';
import {
  createPlant,
  getPlant,
  identifyPlantFromPhoto,
  updatePlant,
  type PlantEnvironment,
  type PlantIdentificationCandidateDto,
  type PlantIdentificationResultDto,
} from '@/services/plants/plantsApi';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import { hydrateLocalPlantPhotos, setLocalPlantPhoto } from './plantPhotoStore';

const MAX_PLANT_NAME_LENGTH = 120;
const MAX_SPECIES_LENGTH = 120;
const MAX_LOCATION_LENGTH = 120;
const MAX_NOTES_LENGTH = 2000;

function buildIdentificationCandidates(
  result: PlantIdentificationResultDto | null
): PlantIdentificationCandidateDto[] {
  if (!result) {
    return [];
  }

  const candidates: PlantIdentificationCandidateDto[] = [];
  const hasPrimary =
    Boolean(result.popularName) ||
    result.commonNames.length > 0 ||
    Boolean(result.scientificName);

  if (hasPrimary) {
    candidates.push({
      popularName: result.popularName,
      commonNames: result.commonNames,
      scientificName: result.scientificName,
      scientificNameWithAuthor: result.scientificNameWithAuthor,
      family: result.family,
      genus: result.genus,
      score: result.score,
    });
  }

  for (const alt of result.alternatives) {
    if (alt.popularName || alt.commonNames.length > 0 || alt.scientificName) {
      candidates.push(alt);
    }
  }

  return candidates;
}

function getCandidateTitle(candidate: PlantIdentificationCandidateDto): string {
  return (
    candidate.popularName ??
    candidate.commonNames[0] ??
    candidate.scientificName ??
    'Espécie identificada'
  );
}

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
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ id?: string }>();
  const editingPlantId = typeof params.id === 'string' && params.id.trim() ? params.id : null;
  const isEditing = editingPlantId !== null;

  const speciesInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const locationInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const notesInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [location, setLocation] = useState('');
  const [environment, setEnvironment] = useState<PlantEnvironment>('INDOOR');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [identificationResult, setIdentificationResult] =
    useState<PlantIdentificationResultDto | null>(null);
  const [selectedCandidateIndex, setSelectedCandidateIndex] = useState(0);
  const [identificationError, setIdentificationError] = useState<string | null>(null);
  const [isLoadingPlant, setIsLoadingPlant] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPlantForEdit = useCallback(async () => {
    if (!editingPlantId) {
      setName('');
      setSpecies('');
      setLocation('');
      setEnvironment('INDOOR');
      setNotes('');
      setPhotoUri(null);
      setNameError(null);
      setErrorMessage(null);
      setIdentificationResult(null);
      setSelectedCandidateIndex(0);
      setIdentificationError(null);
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
      setSpecies(plant.species ?? '');
      setLocation(plant.location ?? '');
      setEnvironment(plant.environment);
      setNotes(plant.notes ?? '');
      setPhotoUri(localPhotos[editingPlantId] ?? plant.photoUrl ?? null);
      setNameError(null);
      setIdentificationResult(null);
      setSelectedCandidateIndex(0);
      setIdentificationError(null);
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
    if (editingPlantId) {
      router.navigate({ pathname: '/plant-detail', params: { id: editingPlantId } });
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.navigate('/');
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
        setIdentificationResult(null);
        setSelectedCandidateIndex(0);
        setIdentificationError(null);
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
        setIdentificationResult(null);
        setSelectedCandidateIndex(0);
        setIdentificationError(null);
      }
    } catch {
      showToast({
        type: 'error',
        message: 'Não foi possível abrir a galeria neste dispositivo.',
      });
    }
  };

  const identificationCandidates = buildIdentificationCandidates(identificationResult);
  const selectedCandidate = identificationCandidates[selectedCandidateIndex] ?? null;

  const handleIdentifyPlant = async () => {
    if (!photoUri || isIdentifying || isSubmitting) {
      return;
    }

    setIsIdentifying(true);
    setIdentificationError(null);
    setIdentificationResult(null);
    setSelectedCandidateIndex(0);

    try {
      const result = await identifyPlantFromPhoto({
        photoUri,
        plantId: editingPlantId,
        lang: 'pt',
      });
      const candidates = buildIdentificationCandidates(result);
      if (!result.identified && candidates.length === 0) {
        const notFoundMessage =
          'Não foi possível identificar a planta nesta foto. Tente outra imagem mais nítida ou preencha manualmente.';
        setIdentificationError(notFoundMessage);
        showToast({ type: 'info', message: notFoundMessage, durationMs: 4000 });
        return;
      }

      setIdentificationResult(result);
      setSelectedCandidateIndex(0);
      showToast({
        type: 'success',
        message: 'Identificação concluída! Confira a sugestão antes de aplicar.',
      });
    } catch (error) {
      const apiError = toApiError(
        error,
        'Não foi possível identificar a planta pela foto. Tente novamente.'
      );
      setIdentificationError(apiError.message);
      showToast({ type: 'error', message: apiError.message, durationMs: 4000 });
    } finally {
      setIsIdentifying(false);
    }
  };

  const handleApplyIdentification = (mode: 'fill-empty' | 'overwrite') => {
    if (!selectedCandidate) {
      return;
    }

    const suggestedName =
      selectedCandidate.popularName ??
      selectedCandidate.commonNames[0] ??
      selectedCandidate.scientificName ??
      '';
    const suggestedSpecies =
      selectedCandidate.scientificName ?? selectedCandidate.popularName ?? '';

    const canFillName = Boolean(suggestedName) && (mode === 'overwrite' || !name.trim());
    const canFillSpecies = Boolean(suggestedSpecies) && (mode === 'overwrite' || !species.trim());

    if (canFillName) {
      setName(suggestedName.slice(0, MAX_PLANT_NAME_LENGTH));
      setNameError(null);
    }
    if (canFillSpecies) {
      setSpecies(suggestedSpecies.slice(0, MAX_SPECIES_LENGTH));
    }

    setIdentificationResult(null);
    setIdentificationError(null);
    showToast({
      type: 'success',
      message: 'Informações aplicadas ao formulário. Revise e salve quando estiver pronto.',
    });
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

    const trimmedSpecies = species.trim();
    const trimmedLocation = location.trim();
    const trimmedNotes = notes.trim();

    try {
      if (editingPlantId) {
        await updatePlant(editingPlantId, {
          name: trimmedName,
          species: trimmedSpecies.length > 0 ? trimmedSpecies : null,
          location: trimmedLocation.length > 0 ? trimmedLocation : null,
          environment,
          notes: trimmedNotes.length > 0 ? trimmedNotes : null,
        });
        let photoPersistFailed = false;
        try {
          await setLocalPlantPhoto(editingPlantId, photoUri);
        } catch {
          photoPersistFailed = true;
        }

        showToast(
          photoPersistFailed
            ? {
                type: 'info',
                message: 'Planta atualizada, mas não foi possível salvar a foto localmente.',
                durationMs: 4500,
              }
            : { type: 'success', message: 'Planta atualizada com sucesso.' }
        );
        router.navigate({ pathname: '/plant-detail', params: { id: editingPlantId } });
      } else {
        const created = await createPlant({
          name: trimmedName,
          species: trimmedSpecies.length > 0 ? trimmedSpecies : null,
          location: trimmedLocation.length > 0 ? trimmedLocation : null,
          environment,
          notes: trimmedNotes.length > 0 ? trimmedNotes : null,
        });
        let photoPersistFailed = false;
        try {
          await setLocalPlantPhoto(created.id, photoUri);
        } catch {
          photoPersistFailed = true;
        }

        showToast(
          photoPersistFailed
            ? {
                type: 'info',
                message: 'Planta cadastrada, mas não foi possível salvar a foto localmente.',
                durationMs: 4500,
              }
            : { type: 'success', message: 'Planta cadastrada com sucesso.' }
        );
        router.replace({ pathname: '/plant-detail', params: { id: created.id } });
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
                      disabled={isIdentifying}
                      onPress={() => {
                        setPhotoUri(null);
                        setIdentificationResult(null);
                        setSelectedCandidateIndex(0);
                        setIdentificationError(null);
                      }}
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
                    disabled={isIdentifying}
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

                <Typography style={styles.photoFormatHint}>
                  Formatos aceitos: JPG ou PNG (máx. 10 MB).
                </Typography>

                {photoUri ? (
                  <Pressable
                    accessibilityLabel="Identificar planta pela foto"
                    accessibilityRole="button"
                    accessibilityState={{ busy: isIdentifying, disabled: isIdentifying || isSubmitting }}
                    disabled={isIdentifying || isSubmitting}
                    onPress={() => void handleIdentifyPlant()}
                    style={({ pressed }) => [
                      styles.identifyButton,
                      (pressed || isIdentifying) && styles.identifyButtonPressed,
                    ]}>
                    {isIdentifying ? (
                      <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                    ) : (
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                        size={16}
                        tintColor={colors.semantic.textInverse}
                      />
                    )}
                    <Typography style={styles.identifyButtonText}>
                      {isIdentifying ? 'Identificando...' : 'Identificar planta'}
                    </Typography>
                  </Pressable>
                ) : null}
              </View>

              {identificationError ? (
                <View style={styles.identificationErrorBox}>
                  <FeedbackBanner message={identificationError} variant="error" />
                </View>
              ) : null}

              {identificationResult && identificationCandidates.length > 0 ? (
                <View style={styles.identificationCard}>
                  <View style={styles.identificationHeader}>
                    <Typography style={styles.identificationTitle}>
                      Resultado da identificação
                    </Typography>
                    <Pressable
                      accessibilityLabel="Fechar sugestão de identificação"
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => setIdentificationResult(null)}>
                      <Typography style={styles.dismissResultText}>Descartar</Typography>
                    </Pressable>
                  </View>

                  {identificationCandidates.map((candidate, index) => {
                    const isSelected = index === selectedCandidateIndex;
                    const confidencePercent =
                      typeof candidate.score === 'number'
                        ? `${Math.round(candidate.score * 100)}%`
                        : null;
                    const extraTaxon = [
                      candidate.family ? `Família: ${candidate.family}` : null,
                      candidate.genus ? `Gênero: ${candidate.genus}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <Pressable
                        key={`${candidate.scientificName ?? candidate.popularName ?? 'candidate'}-${index}`}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => setSelectedCandidateIndex(index)}
                        style={[
                          styles.candidateCard,
                          isSelected && styles.candidateCardSelected,
                        ]}>
                        <View style={styles.candidateTopRow}>
                          <Typography style={styles.candidatePopularName}>
                            {getCandidateTitle(candidate)}
                          </Typography>
                          {confidencePercent ? (
                            <View style={styles.confidenceBadge}>
                              <Typography style={styles.confidenceText}>
                                {confidencePercent}
                              </Typography>
                            </View>
                          ) : null}
                        </View>

                        {candidate.scientificName ? (
                          <Typography style={styles.candidateScientificName}>
                            {candidate.scientificName}
                          </Typography>
                        ) : null}

                        {extraTaxon ? (
                          <Typography style={styles.candidateTaxon}>{extraTaxon}</Typography>
                        ) : null}
                      </Pressable>
                    );
                  })}

                  {identificationResult.careGuidance ? (
                    <Typography style={styles.careGuidanceText}>
                      {identificationResult.careGuidance}
                    </Typography>
                  ) : null}

                  <View style={styles.identificationActions}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        handleApplyIdentification(
                          name.trim() || species.trim() ? 'fill-empty' : 'overwrite'
                        )
                      }
                      style={({ pressed }) => [
                        styles.confirmCandidateButton,
                        pressed && styles.identifyButtonPressed,
                      ]}>
                      <Typography style={styles.confirmCandidateText}>
                        {name.trim() || species.trim()
                          ? 'Preencher campos vazios'
                          : 'Usar esta espécie'}
                      </Typography>
                    </Pressable>

                    {name.trim() || species.trim() ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => handleApplyIdentification('overwrite')}
                        style={styles.overwriteLink}>
                        <Typography style={styles.overwriteLinkText}>
                          Substituir nome e espécie preenchidos
                        </Typography>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ) : null}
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
                  onSubmitEditing={() => speciesInputRef.current?.focus()}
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
                <Typography style={styles.fieldLabel}>Espécie</Typography>
                <Typography style={styles.optionalLabel}>Opcional</Typography>
              </View>
              <View style={styles.inputBox}>
                <TextInput
                  ref={speciesInputRef}
                  accessibilityLabel="Espécie da planta"
                  autoCapitalize="sentences"
                  maxLength={MAX_SPECIES_LENGTH}
                  onChangeText={(value) => {
                    setSpecies(value);
                    setErrorMessage(null);
                  }}
                  onSubmitEditing={() => locationInputRef.current?.focus()}
                  placeholder="Ex.: Monstera deliciosa"
                  placeholderTextColor={colors.semantic.textMuted}
                  returnKeyType="next"
                  selectionColor={colors.semantic.actionPrimary}
                  style={styles.textInput}
                  underlineColorAndroid="transparent"
                  value={species}
                />
              </View>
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
    backgroundColor: colors.semantic.surfaceSecondary,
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
  identifyButton: {
    minHeight: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.actionPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
  },
  identifyButtonPressed: {
    opacity: 0.9,
  },
  identifyButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  identificationErrorBox: {
    marginTop: 10,
  },
  identificationCard: {
    marginTop: 12,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.green[200],
    backgroundColor: colors.green[50],
    gap: 10,
  },
  identificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  identificationTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  dismissResultText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  candidateCard: {
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    gap: 4,
  },
  candidateCardSelected: {
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  candidateTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  candidatePopularName: {
    flex: 1,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  confidenceBadge: {
    backgroundColor: colors.semantic.actionSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  confidenceText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
  },
  candidateScientificName: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    fontStyle: 'italic',
  },
  candidateTaxon: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
  },
  careGuidanceText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  identificationActions: {
    gap: 8,
    marginTop: 2,
  },
  confirmCandidateButton: {
    minHeight: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  confirmCandidateText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  overwriteLink: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  overwriteLinkText: {
    color: colors.semantic.actionPrimary,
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
    backgroundColor: colors.semantic.surfaceSecondary,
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
    backgroundColor: colors.semantic.surfaceSecondary,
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
    backgroundColor: colors.semantic.surfaceSecondary,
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
    backgroundColor: colors.semantic.surfaceSecondary,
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
