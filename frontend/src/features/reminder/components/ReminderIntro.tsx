import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

export function ReminderIntro() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.intro}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.introBell}>
        <SymbolView
          name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
          size={22}
          tintColor={colors.semantic.actionPrimary}
        />
        <View pointerEvents="none" style={styles.bellDot} />
      </View>
      <View style={styles.introCopy}>
        <Typography style={styles.introTitle}>Não esqueça de cuidar!</Typography>
        <Typography color="textSecondary" style={styles.introDescription}>
          Configure um lembrete para manter sua planta saudável.
        </Typography>
      </View>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  intro: {
    minHeight: 76,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  introBell: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginTop: 1,
  },
  bellDot: {
    position: 'absolute',
    right: 1,
    top: 1,
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.surface,
    borderWidth: 1,
    borderColor: colors.semantic.border,
  },
  introCopy: {
    flex: 1,
    minWidth: 0,
  },
  introTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 25.2,
    letterSpacing: 0,
  },
  introDescription: {
    marginTop: 8,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
    maxWidth: 290,
  },
});
