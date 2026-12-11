import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { toApiError } from '@/services/api/errors';
import { scheduleReminderNotification } from '@/services/notifications/reminderNotifications';
import {
  createPlantCareSchedule,
  listPlants,
  type CareLogType,
  type CareRecurrenceType,
} from '@/services/plants/plantsApi';
import { colors, spacing, typography } from '@/theme';

import { CareTypeGroup } from './components/CareTypeGroup';
import { DateTimeSection } from './components/DateTimeSection';
import { NotificationSwitchRow } from './components/NotificationSwitchRow';
import { PlantSelectorField } from './components/PlantSelectorField';
import { RecurrenceSection } from './components/RecurrenceSection';
import { ReminderHeader } from './components/ReminderHeader';
import { ReminderIntro } from './components/ReminderIntro';
import { createInitialReminderDraft } from './data/reminderOptions';
import { addSavedReminder } from './data/reminderStore';
import type { CareType, PlantOption, RecurrenceType, ReminderDraft } from './types';

function mapCareTypeToApi(careType: CareType): CareLogType {
  switch (careType) {
    case 'water':
      return 'WATERING';
    case 'fertilize':
      return 'FERTILIZING';
    case 'prune':
      return 'PRUNING';
  }
}

function mapRecurrenceToApi(recurrence: RecurrenceType): CareRecurrenceType {
  switch (recurrence) {
    case 'none':
      return 'NONE';
    case 'daily':
      return 'DAILY';
    case 'weekly':
      return 'WEEKLY';
    case 'custom':
      return 'CUSTOM_DAYS';
  }
}

function buildScheduledDate(draft: ReminderDraft): Date {
  const scheduled = new Date(draft.date);
  scheduled.setHours(draft.timeHour, draft.timeMinute, 0, 0);
  return scheduled;
}

export function ReminderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ plantId?: string }>();
  const initialPlantId = typeof params.plantId === 'string' ? params.plantId : undefined;

  const [plants, setPlants] = useState<PlantOption[]>([]);
  const [isLoadingPlants, setIsLoadingPlants] = useState(true);
  const [draft, setDraft] = useState<ReminderDraft>(() =>
    createInitialReminderDraft(initialPlantId)
  );
  const [plantError, setPlantError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPlants = useCallback(async () => {
    setIsLoadingPlants(true);
    try {
      const response = await listPlants({ page: 1, limit: 50 });
      const mapped: PlantOption[] = response.items.map((item) => ({
        id: item.id,
        name: item.name,
        species: item.species ?? '',
      }));
      setPlants(mapped);
      setDraft((current) => {
        if (mapped.length === 0) {
          return { ...current, plantId: '' };
        }
        if (initialPlantId && mapped.some((plant) => plant.id === initialPlantId)) {
          return { ...current, plantId: initialPlantId };
        }
        if (mapped.some((plant) => plant.id === current.plantId)) {
          return current;
        }
        return { ...current, plantId: mapped[0].id };
      });
    } catch (error) {
      setErrorMessage(
        toApiError(error, 'Não foi possível carregar suas plantas para o lembrete.').message
      );
    } finally {
      setIsLoadingPlants(false);
    }
  }, [initialPlantId]);

  useFocusEffect(
    useCallback(() => {
      void loadPlants();
    }, [loadPlants])
  );

  const navigateHome = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.navigate('/');
  };

  const handleSave = async () => {
    if (isSubmitting) {
      return;
    }

    if (!draft.plantId) {
      const message =
        plants.length === 0
          ? 'Cadastre uma planta antes de definir um lembrete.'
          : 'Selecione uma planta para vincular ao lembrete.';
      setPlantError(message);
      setErrorMessage(null);
      showToast({ type: 'error', message });
      return;
    }

    if (
      draft.recurrence === 'custom' &&
      (!Number.isFinite(draft.customRecurrence.interval) || draft.customRecurrence.interval < 1)
    ) {
      const message = 'Informe um intervalo válido (mínimo de 1) para a recorrência personalizada.';
      setErrorMessage(message);
      showToast({ type: 'error', message });
      return;
    }

    setPlantError(null);
    setErrorMessage(null);
    setIsSubmitting(true);

    const selectedPlant = plants.find((plant) => plant.id === draft.plantId);
    const scheduledAt = buildScheduledDate(draft);
    const recurrenceType = mapRecurrenceToApi(draft.recurrence);
    const recurrenceIntervalDays =
      draft.recurrence === 'custom'
        ? draft.customRecurrence.unit === 'weeks'
          ? Math.max(1, draft.customRecurrence.interval) * 7
          : Math.max(1, draft.customRecurrence.interval)
        : null;

    try {
      const schedule = await createPlantCareSchedule(draft.plantId, {
        type: mapCareTypeToApi(draft.careType),
        scheduledAt: scheduledAt.toISOString(),
        recurrenceType,
        recurrenceIntervalDays,
      });

      let notificationId: string | null = null;
      let notificationError: string | null = null;
      if (draft.notificationsEnabled) {
        try {
          notificationId = await scheduleReminderNotification({
            plantName: selectedPlant?.name ?? 'sua planta',
            careType: draft.careType,
            scheduledAt,
            recurrence: draft.recurrence,
            customRecurrence: draft.customRecurrence,
          });
        } catch (error) {
          notificationId = null;
          notificationError =
            error instanceof Error ? error.message : 'Falha ao agendar notificação local.';
          console.warn('Failed to schedule local notification:', error);
        }
      }

      addSavedReminder(draft, {
        plantName: selectedPlant?.name ?? 'Planta',
        scheduleId: schedule.id,
        notificationId,
      });

      if (notificationError) {
        showToast({
          type: 'info',
          message: `Lembrete salvo, mas não foi possível agendar a notificação: ${notificationError}`,
          durationMs: 4500,
        });
      } else if (draft.notificationsEnabled && !notificationId) {
        showToast({
          type: 'info',
          message:
            'Lembrete salvo! Permita notificações nas configurações do navegador ou dispositivo para receber alertas.',
          durationMs: 4500,
        });
      } else {
        showToast({ type: 'success', message: 'Lembrete criado com sucesso.' });
      }

      router.replace('/reminders');
    } catch (error) {
      const failureMessage = toApiError(
        error,
        'Não foi possível salvar o lembrete. Tente novamente.'
      ).message;
      setErrorMessage(failureMessage);
      showToast({ type: 'error', message: failureMessage, durationMs: 4000 });
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        bounces={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(44, insets.top),
            paddingBottom: Math.max(20, insets.bottom + 12),
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <ReminderHeader onBack={navigateHome} />
        <ReminderIntro />

        <View style={styles.form}>
          <PlantSelectorField
            error={plantError}
            onSelectPlant={(plantId) => {
              setPlantError(null);
              setErrorMessage(null);
              setDraft((current) => ({ ...current, plantId }));
            }}
            plants={plants}
            selectedPlantId={draft.plantId}
          />

          <CareTypeGroup
            onChange={(careType) => setDraft((current) => ({ ...current, careType }))}
            value={draft.careType}
          />

          <DateTimeSection
            date={draft.date}
            hour={draft.timeHour}
            minute={draft.timeMinute}
            onChangeDate={(date) => setDraft((current) => ({ ...current, date }))}
            onChangeTime={(timeHour, timeMinute) =>
              setDraft((current) => ({ ...current, timeHour, timeMinute }))
            }
          />

          <RecurrenceSection
            customConfig={draft.customRecurrence}
            onChange={(recurrence) => setDraft((current) => ({ ...current, recurrence }))}
            onChangeCustom={(customRecurrence) =>
              setDraft((current) => ({ ...current, customRecurrence }))
            }
            value={draft.recurrence}
          />

          <NotificationSwitchRow
            onValueChange={(notificationsEnabled) =>
              setDraft((current) => ({ ...current, notificationsEnabled }))
            }
            value={draft.notificationsEnabled}
          />

          <FeedbackBanner message={errorMessage} variant="error" />

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                busy: isSubmitting || isLoadingPlants,
                disabled: isSubmitting || isLoadingPlants,
              }}
              disabled={isSubmitting || isLoadingPlants}
              onPress={() => void handleSave()}
              style={styles.saveButton}>
              {isSubmitting || isLoadingPlants ? (
                <ActivityIndicator color={colors.semantic.textInverse} size="small" />
              ) : (
                <Typography style={styles.saveText}>Salvar lembrete</Typography>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={navigateHome}
              style={styles.cancelButton}>
              <Typography style={styles.cancelText}>Cancelar</Typography>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  form: {
    marginTop: 16,
    width: '100%',
    gap: 16,
  },
  actions: {
    minHeight: 104,
  },
  saveButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  saveText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  cancelButton: {
    minHeight: 44,
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
    letterSpacing: 0,
  },
});
