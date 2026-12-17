import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { toApiError } from '@/services/api/errors';
import {
  cancelReminderNotification,
  scheduleReminderNotification,
} from '@/services/notifications/reminderNotifications';
import {
  createPlantCareSchedule,
  listPlantCareSchedules,
  listPlants,
  updateCareSchedule,
  type CareLogType,
  type CareRecurrenceType,
} from '@/services/plants/plantsApi';
import { type AppColors, spacing, typography, useAppTheme } from '@/theme';

import { CareTypeGroup } from './components/CareTypeGroup';
import { DateTimeSection } from './components/DateTimeSection';
import { NotificationSwitchRow } from './components/NotificationSwitchRow';
import { PlantSelectorField } from './components/PlantSelectorField';
import { RecurrenceSection } from './components/RecurrenceSection';
import { ReminderHeader } from './components/ReminderHeader';
import { ReminderIntro } from './components/ReminderIntro';
import { createInitialReminderDraft } from './data/reminderOptions';
import {
  addSavedReminder,
  hydrateSavedReminders,
  syncRemindersFromBackend,
  updateSavedReminder,
  useSavedReminders,
  type SavedReminder,
} from './data/reminderStore';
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

function mapApiCareType(type: CareLogType): CareType {
  switch (type) {
    case 'FERTILIZING':
      return 'fertilize';
    case 'PRUNING':
      return 'prune';
    default:
      return 'water';
  }
}

function mapApiRecurrence(recurrenceType: string): RecurrenceType {
  switch (recurrenceType) {
    case 'DAILY':
      return 'daily';
    case 'WEEKLY':
      return 'weekly';
    case 'CUSTOM_DAYS':
      return 'custom';
    default:
      return 'none';
  }
}

function didNotificationScheduleChange(
  previous: SavedReminder,
  nextDraft: ReminderDraft,
  nextScheduledAt: Date,
  nextPlantName: string
): boolean {
  const previousScheduledAt = new Date(previous.dateIso);
  previousScheduledAt.setHours(previous.timeHour, previous.timeMinute, 0, 0);

  if (previous.plantName.trim() !== nextPlantName.trim()) {
    return true;
  }
  if (previous.careType !== nextDraft.careType) {
    return true;
  }
  if (previousScheduledAt.getTime() !== nextScheduledAt.getTime()) {
    return true;
  }
  if (previous.recurrence !== nextDraft.recurrence) {
    return true;
  }
  if (
    nextDraft.recurrence === 'custom' &&
    (previous.customRecurrence.interval !== nextDraft.customRecurrence.interval ||
      previous.customRecurrence.unit !== nextDraft.customRecurrence.unit)
  ) {
    return true;
  }
  return false;
}

export function ReminderScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ plantId?: string; scheduleId?: string }>();
  const initialPlantId = typeof params.plantId === 'string' ? params.plantId : undefined;
  const scheduleId =
    typeof params.scheduleId === 'string' && params.scheduleId.length > 0
      ? params.scheduleId
      : undefined;
  const isEditMode = Boolean(scheduleId);

  const savedReminders = useSavedReminders();
  const editingReminder = scheduleId
    ? savedReminders.find((item) => item.id === scheduleId || item.scheduleId === scheduleId)
    : undefined;
  const isCompletedRepeatMode = editingReminder?.status === 'COMPLETED';
  const hasEditingReminderRef = useRef(Boolean(editingReminder));
  const loadedScheduleIdRef = useRef<string | null>(null);

  useEffect(() => {
    hasEditingReminderRef.current = Boolean(editingReminder);
  }, [editingReminder]);

  const [plants, setPlants] = useState<PlantOption[]>([]);
  const [isLoadingPlants, setIsLoadingPlants] = useState(true);
  const [draft, setDraft] = useState<ReminderDraft>(() =>
    createInitialReminderDraft(initialPlantId)
  );
  const [plantError, setPlantError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!scheduleId) {
      loadedScheduleIdRef.current = null;
      return;
    }
    if (!editingReminder || loadedScheduleIdRef.current === scheduleId) {
      return;
    }

    loadedScheduleIdRef.current = scheduleId;
    const savedDate = new Date(editingReminder.dateIso);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const initialDate =
      editingReminder.status === 'COMPLETED' && savedDate < todayStart ? new Date() : savedDate;

    setDraft({
      plantId: editingReminder.plantId,
      careType: editingReminder.careType,
      date: initialDate,
      timeHour: editingReminder.timeHour,
      timeMinute: editingReminder.timeMinute,
      recurrence: editingReminder.recurrence,
      customRecurrence: { ...editingReminder.customRecurrence },
      notificationsEnabled:
        editingReminder.status === 'COMPLETED' ? true : editingReminder.notificationsEnabled,
    });
  }, [editingReminder, scheduleId]);

  const loadPlants = useCallback(async () => {
    setIsLoadingPlants(true);
    try {
      if (isEditMode) {
        await hydrateSavedReminders();
      }
      const response = await listPlants({ page: 1, limit: 50 });
      const mapped: PlantOption[] = response.items.map((item) => ({
        id: item.id,
        name: item.name,
        species: item.species ?? '',
      }));
      setPlants(mapped);

      if (scheduleId && !hasEditingReminderRef.current) {
        const scheduleGroups = await Promise.all(
          response.items.map(async (plant) => {
            const schedules = await listPlantCareSchedules(plant.id);
            return schedules.map((schedule): SavedReminder => {
              const scheduledDate = new Date(schedule.scheduledAt);
              const intervalDays = schedule.recurrenceIntervalDays ?? 3;
              const isWholeWeeks =
                schedule.recurrenceType === 'CUSTOM_DAYS' &&
                intervalDays >= 7 &&
                intervalDays % 7 === 0;
              return {
                id: schedule.id,
                scheduleId: schedule.id,
                notificationId: null,
                plantId: plant.id,
                plantName: plant.name,
                careType: mapApiCareType(schedule.type),
                dateIso: scheduledDate.toISOString(),
                timeHour: scheduledDate.getHours(),
                timeMinute: scheduledDate.getMinutes(),
                recurrence: mapApiRecurrence(schedule.recurrenceType),
                customRecurrence: isWholeWeeks
                  ? { interval: intervalDays / 7, unit: 'weeks' }
                  : { interval: intervalDays, unit: 'days' },
                notificationsEnabled: true,
                createdAt: schedule.createdAt ?? schedule.scheduledAt,
              };
            });
          })
        );
        await syncRemindersFromBackend(scheduleGroups.flat());
      } else if (!isEditMode) {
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
      }
    } catch (error) {
      setErrorMessage(
        toApiError(error, 'Não foi possível carregar suas plantas para o lembrete.').message
      );
    } finally {
      setIsLoadingPlants(false);
    }
  }, [initialPlantId, isEditMode, scheduleId]);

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
      if (isEditMode && scheduleId && !isCompletedRepeatMode) {
        const targetScheduleId = editingReminder?.scheduleId ?? scheduleId;
        await updateCareSchedule(targetScheduleId, {
          type: mapCareTypeToApi(draft.careType),
          scheduledAt: scheduledAt.toISOString(),
          recurrenceType,
          recurrenceIntervalDays,
        });

        let notificationId: string | null = editingReminder?.notificationId ?? null;
        let notificationError: string | null = null;
        const nextPlantName = selectedPlant?.name ?? editingReminder?.plantName ?? '';
        const scheduleChanged = editingReminder
          ? didNotificationScheduleChange(editingReminder, draft, scheduledAt, nextPlantName)
          : true;

        if (!draft.notificationsEnabled) {
          await cancelReminderNotification(editingReminder?.notificationId);
          notificationId = null;
        } else if (
          editingReminder?.notificationsEnabled &&
          editingReminder.notificationId &&
          !scheduleChanged
        ) {
          notificationId = editingReminder.notificationId;
        } else {
          await cancelReminderNotification(editingReminder?.notificationId);
          try {
            notificationId = await scheduleReminderNotification({
              plantName: nextPlantName,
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

        const updated = updateSavedReminder(
          editingReminder?.id ?? targetScheduleId,
          draft,
          {
            plantName: selectedPlant?.name ?? editingReminder?.plantName ?? 'Planta',
            notificationId,
          }
        );
        if (!updated) {
          addSavedReminder(draft, {
            plantName: selectedPlant?.name ?? 'Planta',
            scheduleId: targetScheduleId,
            notificationId,
          });
        }

        if (notificationError) {
          showToast({
            type: 'info',
            message: `Lembrete atualizado, mas não foi possível agendar a notificação: ${notificationError}`,
            durationMs: 4500,
          });
        } else if (draft.notificationsEnabled && !notificationId) {
          showToast({
            type: 'info',
            message:
              'Lembrete atualizado! Permita notificações nas configurações do navegador ou dispositivo para receber alertas.',
            durationMs: 4500,
          });
        } else {
          showToast({ type: 'success', message: 'Lembrete atualizado com sucesso.' });
        }

        router.navigate('/reminders');
        return;
      }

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
            plantName: selectedPlant?.name ?? '',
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

      router.navigate('/reminders');
    } catch (error) {
      const failureMessage = toApiError(
        error,
        'Não foi possível salvar o lembrete. Tente novamente.'
      ).message;
      setErrorMessage(failureMessage);
      showToast({ type: 'error', message: failureMessage, durationMs: 4000 });
    } finally {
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
        <ReminderHeader
          onBack={navigateHome}
          title={
            isCompletedRepeatMode
              ? 'Repetir lembrete'
              : isEditMode
                ? 'Editar lembrete'
                : 'Definir lembrete'
          }
        />
        <ReminderIntro />

        {isLoadingPlants && (isEditMode ? !editingReminder : plants.length === 0) ? (
          <View style={styles.loadingBanner}>
            <ActivityIndicator color={colors.semantic.actionPrimary} size="small" />
            <Typography color="textSecondary" style={styles.loadingText}>
              {isEditMode ? 'Carregando dados do lembrete...' : 'Carregando plantas...'}
            </Typography>
          </View>
        ) : null}

        <View style={styles.form}>
          <PlantSelectorField
            disabled={isEditMode}
            error={plantError}
            onSelectPlant={(plantId) => {
              setPlantError(null);
              setErrorMessage(null);
              setDraft((current) => ({ ...current, plantId }));
            }}
            plants={
              plants.length > 0
                ? plants
                : editingReminder
                  ? [{ id: editingReminder.plantId, name: editingReminder.plantName, species: '' }]
                  : plants
            }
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
                busy: isSubmitting,
                disabled:
                  isSubmitting || (isEditMode ? !editingReminder : isLoadingPlants),
              }}
              disabled={isSubmitting || (isEditMode ? !editingReminder : isLoadingPlants)}
              onPress={() => void handleSave()}
              style={styles.saveButton}>
              {isSubmitting ? (
                <ActivityIndicator color={colors.semantic.textInverse} size="small" />
              ) : (
                <Typography style={styles.saveText}>
                  {isCompletedRepeatMode
                    ? 'Reativar lembrete'
                    : isEditMode
                      ? 'Salvar alterações'
                      : 'Salvar lembrete'}
                </Typography>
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

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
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
  loadingBanner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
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
