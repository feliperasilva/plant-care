import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { colors, spacing, typography } from '@/theme';

import { CareTypeGroup } from './components/CareTypeGroup';
import { DateTimeSection } from './components/DateTimeSection';
import { NotificationSwitchRow } from './components/NotificationSwitchRow';
import { PlantSelectorField } from './components/PlantSelectorField';
import { RecurrenceSection } from './components/RecurrenceSection';
import { ReminderHeader } from './components/ReminderHeader';
import { ReminderIntro } from './components/ReminderIntro';
import { createInitialReminderDraft, PLANT_OPTIONS } from './data/reminderOptions';
import { addSavedReminder } from './data/reminderStore';
import type { ReminderDraft } from './types';

export function ReminderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [draft, setDraft] = useState<ReminderDraft>(() => createInitialReminderDraft());
  const [plantError, setPlantError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigateHome = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.navigate('/');
  };

  const handleSave = () => {
    if (isSubmitting) {
      return;
    }

    if (!draft.plantId) {
      const message = 'Selecione uma planta para vincular ao lembrete.';
      setPlantError(message);
      setErrorMessage(null);
      showToast({ type: 'error', message: 'Selecione uma planta para continuar.' });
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

    try {
      addSavedReminder(draft);
      showToast({ type: 'success', message: 'Lembrete criado com sucesso.' });
      router.replace('/reminders');
    } catch {
      const failureMessage = 'Não foi possível salvar o lembrete. Tente novamente.';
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
            plants={PLANT_OPTIONS}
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
              accessibilityState={{ disabled: isSubmitting }}
              disabled={isSubmitting}
              onPress={handleSave}
              style={styles.saveButton}>
              <Typography style={styles.saveText}>Salvar lembrete</Typography>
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
