import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, typography, useAppTheme } from '@/theme';

interface ReminderHeaderProps {
  onBack: () => void;
  title?: string;
}

export function ReminderHeader({ onBack, title = 'Definir lembrete' }: ReminderHeaderProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityLabel="Voltar para a Home"
        accessibilityRole="button"
        hitSlop={8}
        onPress={onBack}
        style={styles.backButton}>
        <SymbolView
          name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
          size={20}
          tintColor={colors.semantic.actionPrimary}
        />
      </Pressable>
      <Typography accessibilityRole="header" style={styles.pageTitle}>
        {title}
      </Typography>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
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
});
