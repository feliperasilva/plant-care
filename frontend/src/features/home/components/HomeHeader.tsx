import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, radius, spacing, typography } from '@/theme';

type HomeHeaderProps = {
  greetingName: string;
};

export function HomeHeader({ greetingName }: HomeHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <Image
          accessibilityLabel="PlantCare"
          contentFit="contain"
          source={require('@/assets/images/brand/plantcare-logo.svg')}
          style={styles.brandSignature}
        />

        <Pressable
          accessibilityLabel="Abrir lembretes"
          accessibilityRole="button"
          disabled
          style={styles.reminderButton}>
          <SymbolView
            name={{ ios: 'bell.fill', android: 'notifications', web: 'notifications' }}
            size={22}
            tintColor={colors.semantic.actionPrimary}
          />
          <View pointerEvents="none" style={styles.notificationDot} />
        </Pressable>
      </View>

      <Typography style={styles.greeting}>Bom dia, {greetingName}!</Typography>
      <Typography color="textSecondary" style={styles.welcomeMessage}>
        Vamos cuidar das suas plantas?
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
  },
  brandRow: {
    height: 105,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandSignature: {
    width: 132,
    height: 105,
  },
  reminderButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.gray300,
    borderRadius: radius.lg,
    backgroundColor: colors.neutral.gray100,
  },
  notificationDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.green[800],
  },
  greeting: {
    marginTop: 12,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: typography.fontSize['2xl'] * 1.3,
    letterSpacing: typography.letterSpacing.normal,
  },
  welcomeMessage: {
    marginTop: spacing.xs * 2,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * typography.lineHeight.normal,
    letterSpacing: typography.letterSpacing.normal,
  },
});
