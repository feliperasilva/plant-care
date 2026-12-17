import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import { formatReminderDate, formatReminderTime } from '../data/reminderOptions';

interface DateTimeSectionProps {
  date: Date;
  hour: number;
  minute: number;
  onChangeDate: (nextDate: Date) => void;
  onChangeTime: (hour: number, minute: number) => void;
}

type ActivePicker = 'date' | 'time' | null;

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

const HOURS = Array.from({ length: 24 }, (_, index) => index);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);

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

export function DateTimeSection({
  date,
  hour,
  minute,
  onChangeDate,
  onChangeTime,
}: DateTimeSectionProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [draftDate, setDraftDate] = useState<Date>(date);
  const [viewYear, setViewYear] = useState<number>(date.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(date.getMonth());
  const [draftHour, setDraftHour] = useState<number>(hour);
  const [draftMinute, setDraftMinute] = useState<number>(minute);

  const openDatePicker = () => {
    const initial = new Date(date);
    setDraftDate(initial);
    setViewYear(initial.getFullYear());
    setViewMonth(initial.getMonth());
    setActivePicker('date');
  };

  const openTimePicker = () => {
    setDraftHour(hour);
    setDraftMinute(minute);
    setActivePicker('time');
  };

  const handleConfirm = () => {
    if (activePicker === 'date') {
      onChangeDate(draftDate);
    } else if (activePicker === 'time') {
      onChangeTime(draftHour, draftMinute);
    }
    setActivePicker(null);
  };

  const shiftMonth = (delta: number) => {
    const shifted = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(shifted.getFullYear());
    setViewMonth(shifted.getMonth());
  };

  const shiftYear = (delta: number) => {
    setViewYear((current) => current + delta);
  };

  const selectQuickDay = (offsetDays: number) => {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    target.setHours(0, 0, 0, 0);
    setDraftDate(target);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const calendarCells = buildCalendarDays(viewYear, viewMonth);

  const formattedDate = formatReminderDate(date);
  const formattedTime = formatReminderTime(hour, minute);

  return (
    <View style={styles.section}>
      <View style={styles.column}>
        <Typography style={styles.label}>Data</Typography>
        <Pressable
          accessibilityHint="Abre o calendário para selecionar dia, mês e ano"
          accessibilityLabel={`Data: ${formattedDate}`}
          accessibilityRole="button"
          onPress={openDatePicker}
          style={styles.field}>
          <SymbolView
            name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
            size={18}
            tintColor={colors.semantic.actionPrimary}
          />
          <Typography numberOfLines={1} style={styles.fieldValue}>
            {formattedDate}
          </Typography>
        </Pressable>
      </View>

      <View style={styles.column}>
        <Typography style={styles.label}>Horário</Typography>
        <Pressable
          accessibilityHint="Abre o seletor de horário"
          accessibilityLabel={`Horário: ${formattedTime}`}
          accessibilityRole="button"
          onPress={openTimePicker}
          style={styles.field}>
          <SymbolView
            name={{ ios: 'clock', android: 'schedule', web: 'schedule' }}
            size={18}
            tintColor={colors.semantic.actionPrimary}
          />
          <Typography numberOfLines={1} style={styles.fieldValue}>
            {formattedTime}
          </Typography>
        </Pressable>
      </View>

      <Modal
        animationType="fade"
        onRequestClose={() => setActivePicker(null)}
        transparent
        visible={activePicker !== null}>
        <Pressable onPress={() => setActivePicker(null)} style={styles.backdrop}>
          <Pressable onPress={(event) => event.stopPropagation()} style={styles.sheet}>
            <Typography style={styles.sheetTitle}>
              {activePicker === 'date' ? 'Selecionar data' : 'Selecionar horário'}
            </Typography>

            {activePicker === 'date' ? (
              <View style={styles.pickerBody}>
                <View style={styles.quickRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => selectQuickDay(0)}
                    style={styles.quickChip}>
                    <Typography style={styles.quickChipText}>Hoje</Typography>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => selectQuickDay(1)}
                    style={styles.quickChip}>
                    <Typography style={styles.quickChipText}>Amanhã</Typography>
                  </Pressable>
                  <Typography style={styles.selectedPreview}>
                    {formatReminderDate(draftDate)}
                  </Typography>
                </View>

                <View style={styles.calendarNav}>
                  <View style={styles.navGroup}>
                    <Pressable
                      accessibilityLabel="Mês anterior"
                      accessibilityRole="button"
                      onPress={() => shiftMonth(-1)}
                      style={styles.navButton}>
                      <SymbolView
                        name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                        size={16}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </Pressable>
                    <Typography style={styles.monthLabel}>{MONTH_NAMES[viewMonth]}</Typography>
                    <Pressable
                      accessibilityLabel="Próximo mês"
                      accessibilityRole="button"
                      onPress={() => shiftMonth(1)}
                      style={styles.navButton}>
                      <SymbolView
                        name={{
                          ios: 'chevron.right',
                          android: 'chevron_right',
                          web: 'chevron_right',
                        }}
                        size={16}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.navGroup}>
                    <Pressable
                      accessibilityLabel="Ano anterior"
                      accessibilityRole="button"
                      onPress={() => shiftYear(-1)}
                      style={styles.navButton}>
                      <SymbolView
                        name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                        size={16}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </Pressable>
                    <Typography style={styles.yearLabel}>{viewYear}</Typography>
                    <Pressable
                      accessibilityLabel="Próximo ano"
                      accessibilityRole="button"
                      onPress={() => shiftYear(1)}
                      style={styles.navButton}>
                      <SymbolView
                        name={{
                          ios: 'chevron.right',
                          android: 'chevron_right',
                          web: 'chevron_right',
                        }}
                        size={16}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.weekHeader}>
                  {WEEKDAY_LABELS.map((weekday, idx) => (
                    <View key={`${weekday}-${idx}`} style={styles.dayCell}>
                      <Typography color="textMuted" style={styles.weekdayText}>
                        {weekday}
                      </Typography>
                    </View>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {calendarCells.map((cellDate, idx) => {
                    if (!cellDate) {
                      return <View key={`empty-${idx}`} style={styles.dayCell} />;
                    }
                    const selected = isSameDay(cellDate, draftDate);
                    const isToday = isSameDay(cellDate, today);

                    return (
                      <Pressable
                        accessibilityLabel={formatReminderDate(cellDate)}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={cellDate.toISOString()}
                        onPress={() => setDraftDate(cellDate)}
                        style={[
                          styles.dayCell,
                          styles.dayButton,
                          isToday && !selected && styles.todayCell,
                          selected && styles.selectedDayCell,
                        ]}>
                        <Typography
                          style={[styles.dayText, selected && styles.selectedDayText]}>
                          {cellDate.getDate()}
                        </Typography>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : (
              <View style={styles.pickerBody}>
                <View style={styles.timePreviewBox}>
                  <Typography style={styles.timePreviewText}>
                    {formatReminderTime(draftHour, draftMinute)}
                  </Typography>
                </View>

                <View style={styles.quickRow}>
                  {[
                    { label: '07:00', h: 7, m: 0 },
                    { label: '08:00', h: 8, m: 0 },
                    { label: '12:00', h: 12, m: 0 },
                    { label: '18:00', h: 18, m: 0 },
                    { label: '20:00', h: 20, m: 0 },
                  ].map((preset) => {
                    const activePreset = draftHour === preset.h && draftMinute === preset.m;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        key={preset.label}
                        onPress={() => {
                          setDraftHour(preset.h);
                          setDraftMinute(preset.m);
                        }}
                        style={[styles.quickChip, activePreset && styles.quickChipActive]}>
                        <Typography
                          style={[
                            styles.quickChipText,
                            activePreset && styles.quickChipTextActive,
                          ]}>
                          {preset.label}
                        </Typography>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.timeWheelsRow}>
                  <View style={styles.wheelColumn}>
                    <Typography color="textMuted" style={styles.wheelHeader}>
                      Hora
                    </Typography>
                    <ScrollView showsVerticalScrollIndicator={false} style={styles.wheelList}>
                      {HOURS.map((item) => {
                        const selected = item === draftHour;
                        return (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            key={`h-${item}`}
                            onPress={() => setDraftHour(item)}
                            style={[styles.wheelItem, selected && styles.wheelItemSelected]}>
                            <Typography
                              style={[
                                styles.wheelItemText,
                                selected && styles.wheelItemTextSelected,
                              ]}>
                              {String(item).padStart(2, '0')}
                            </Typography>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>

                  <View style={styles.wheelColumn}>
                    <Typography color="textMuted" style={styles.wheelHeader}>
                      Minuto
                    </Typography>
                    <ScrollView showsVerticalScrollIndicator={false} style={styles.wheelList}>
                      {MINUTES.map((item) => {
                        const selected = item === draftMinute;
                        return (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            key={`m-${item}`}
                            onPress={() => setDraftMinute(item)}
                            style={[styles.wheelItem, selected && styles.wheelItemSelected]}>
                            <Typography
                              style={[
                                styles.wheelItemText,
                                selected && styles.wheelItemTextSelected,
                              ]}>
                              {String(item).padStart(2, '0')}
                            </Typography>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>
              </View>
            )}

            <View style={styles.sheetActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setActivePicker(null)}
                style={styles.sheetCancelButton}>
                <Typography style={styles.sheetCancelText}>Cancelar</Typography>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={handleConfirm}
                style={styles.sheetConfirmButton}>
                <Typography style={styles.sheetConfirmText}>Confirmar</Typography>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  section: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    minHeight: 20,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
    letterSpacing: 0,
  },
  field: {
    minHeight: 52,
    marginTop: 8,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  fieldValue: {
    flex: 1,
    minWidth: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 27, 0.35)',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  sheet: {
    backgroundColor: colors.semantic.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    padding: spacing.md,
  },
  sheetTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 25.2,
  },
  pickerBody: {
    marginTop: spacing.sm,
    gap: 12,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  quickChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipActive: {
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  quickChipText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  quickChipTextActive: {
    color: colors.semantic.actionPrimary,
  },
  selectedPreview: {
    marginLeft: 'auto',
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  calendarNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  navGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navButton: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    minWidth: 82,
    textAlign: 'center',
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  yearLabel: {
    minWidth: 46,
    textAlign: 'center',
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  weekHeader: {
    flexDirection: 'row',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButton: {
    borderRadius: radius.md,
  },
  todayCell: {
    borderWidth: 1,
    borderColor: colors.semantic.actionPrimary,
  },
  selectedDayCell: {
    backgroundColor: colors.semantic.actionPrimary,
  },
  weekdayText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  dayText: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  selectedDayText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
  },
  timePreviewBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
    borderWidth: 1,
    borderColor: colors.semantic.actionPrimary,
  },
  timePreviewText: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
  },
  timeWheelsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  wheelColumn: {
    flex: 1,
    gap: 6,
  },
  wheelHeader: {
    textAlign: 'center',
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  wheelList: {
    height: 180,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: 4,
  },
  wheelItem: {
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelItemSelected: {
    backgroundColor: colors.semantic.actionPrimary,
  },
  wheelItemText: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.base,
  },
  wheelItemTextSelected: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
  },
  sheetActions: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  sheetCancelButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCancelText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  sheetConfirmButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetConfirmText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
});
