import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Typography } from '@/components/ui/Typography';
import { colors, radius, spacing, typography } from '@/theme';

import { CARE_OPTIONS, formatReminderDate, formatReminderTime } from './data/reminderOptions';
import {
  removeSavedReminder,
  toggleReminderNotification,
  useSavedReminders,
  type SavedReminder,
} from './data/reminderStore';

function formatRecurrenceLabel(reminder: SavedReminder): string {
  switch (reminder.recurrence) {
    case 'none':
      return 'Não repetir';
    case 'daily':
      return 'Diariamente';
    case 'weekly':
      return 'Semanalmente';
    case 'custom': {
      const { interval, unit } = reminder.customRecurrence;
      const unitLabel =
        unit === 'days'
          ? interval === 1
            ? 'dia'
            : 'dias'
          : interval === 1
            ? 'semana'
            : 'semanas';
      return `A cada ${interval} ${unitLabel}`;
    }
  }
}

export function SavedRemindersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reminders = useSavedReminders();

  const navigateHome = () => {
    router.navigate('/');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        bounces={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(44, insets.top),
            paddingBottom: Math.max(24, insets.bottom + 16),
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Voltar para a Home"
            accessibilityRole="button"
            hitSlop={8}
            onPress={navigateHome}
            style={styles.backButton}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={20}
              tintColor={colors.semantic.actionPrimary}
            />
          </Pressable>
          <Typography accessibilityRole="header" style={styles.pageTitle}>
            Lembretes salvos
          </Typography>
        </View>

        <View style={styles.summaryRow}>
          <Typography color="textSecondary" style={styles.summaryText}>
            {reminders.length === 1
              ? '1 lembrete configurado'
              : `${reminders.length} lembretes configurados`}
          </Typography>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate('/reminder')}
            style={styles.newButton}>
            <SymbolView
              name={{ ios: 'plus', android: 'add', web: 'add' }}
              size={16}
              tintColor={colors.semantic.textInverse}
            />
            <Typography style={styles.newButtonText}>Novo lembrete</Typography>
          </Pressable>
        </View>

        {reminders.length === 0 ? (
          <View style={styles.emptyCard}>
            <SymbolView
              name={{ ios: 'bell.slash', android: 'notifications_off', web: 'notifications_off' }}
              size={28}
              tintColor={colors.semantic.actionPrimary}
            />
            <Typography style={styles.emptyTitle}>Nenhum lembrete salvo</Typography>
            <Typography color="textSecondary" style={styles.emptyDescription}>
              Crie um lembrete para acompanhar os cuidados de rega, adubação e poda das suas
              plantas.
            </Typography>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.navigate('/reminder')}
              style={styles.emptyCta}>
              <Typography style={styles.emptyCtaText}>Definir lembrete</Typography>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            {reminders.map((item) => {
              const careOption =
                CARE_OPTIONS.find((option) => option.id === item.careType) ?? CARE_OPTIONS[0];
              const formattedDate = formatReminderDate(new Date(item.dateIso));
              const formattedTime = formatReminderTime(item.timeHour, item.timeMinute);

              return (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={styles.careBadge}>
                      <SymbolView
                        name={{
                          ios: careOption.iosSymbol,
                          android: careOption.materialSymbol,
                          web: careOption.materialSymbol,
                        }}
                        size={16}
                        tintColor={colors.semantic.actionPrimary}
                      />
                      <Typography style={styles.careBadgeText}>{careOption.label}</Typography>
                    </View>

                    <Pressable
                      accessibilityLabel={`Excluir lembrete de ${item.plantName}`}
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => removeSavedReminder(item.id)}
                      style={styles.deleteButton}>
                      <SymbolView
                        name={{ ios: 'trash', android: 'delete_outline', web: 'delete_outline' }}
                        size={18}
                        tintColor={colors.semantic.textMuted}
                      />
                    </Pressable>
                  </View>

                  <Typography style={styles.plantName}>{item.plantName}</Typography>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <SymbolView
                        name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
                        size={15}
                        tintColor={colors.semantic.actionPrimary}
                      />
                      <Typography color="textSecondary" style={styles.metaText}>
                        {formattedDate}
                      </Typography>
                    </View>
                    <View style={styles.metaItem}>
                      <SymbolView
                        name={{ ios: 'clock', android: 'schedule', web: 'schedule' }}
                        size={15}
                        tintColor={colors.semantic.actionPrimary}
                      />
                      <Typography color="textSecondary" style={styles.metaText}>
                        {formattedTime}
                      </Typography>
                    </View>
                    <View style={styles.metaItem}>
                      <SymbolView
                        name={{ ios: 'repeat', android: 'repeat', web: 'repeat' }}
                        size={15}
                        tintColor={colors.semantic.actionPrimary}
                      />
                      <Typography color="textSecondary" style={styles.metaText}>
                        {formatRecurrenceLabel(item)}
                      </Typography>
                    </View>
                  </View>

                  <Pressable
                    accessibilityLabel={`Notificações para ${item.plantName}`}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: item.notificationsEnabled }}
                    onPress={() => toggleReminderNotification(item.id)}
                    style={styles.notifyRow}>
                    <Typography style={styles.notifyLabel}>Receber notificação</Typography>
                    <View
                      style={[
                        styles.switchTrack,
                        item.notificationsEnabled ? styles.switchTrackOn : styles.switchTrackOff,
                      ]}>
                      <View style={styles.switchThumb} />
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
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
  header: {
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
  pageTitle: {
    marginLeft: 6,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: 0,
  },
  summaryRow: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryText: {
    flex: 1,
    minWidth: 0,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
  },
  newButton: {
    minHeight: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.actionPrimary,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  newButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  list: {
    marginTop: 16,
    gap: 12,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: 16,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  careBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.semantic.actionSecondary,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  careBadgeText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  deleteButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantName: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 25.2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
  },
  notifyRow: {
    marginTop: 2,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.semantic.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifyLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  switchTrack: {
    width: 46,
    height: 28,
    borderRadius: 100,
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'flex-end',
  },
  switchTrackOff: {
    backgroundColor: colors.semantic.border,
    alignItems: 'flex-start',
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.surface,
  },
  emptyCard: {
    marginTop: 24,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    textAlign: 'center',
  },
  emptyDescription: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: 6,
    minHeight: 48,
    width: '100%',
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
});
