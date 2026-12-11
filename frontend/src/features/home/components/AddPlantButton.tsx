import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, typography } from '@/theme';

export function AddPlantButton() {
  const router = useRouter();

  return (
    <Pressable
      accessibilityLabel="Adicionar planta"
      accessibilityRole="button"
      onPress={() => router.push('/add-plant')}
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
      <SymbolView
        accessibilityElementsHidden
        importantForAccessibility="no"
        name={{ ios: 'plus', android: 'add', web: 'add' }}
        size={20}
        tintColor={colors.semantic.textInverse}
      />
      <Typography style={styles.label}>Adicionar planta</Typography>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
  },
  buttonPressed: {
    opacity: 0.9,
  },
  label: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.2,
    letterSpacing: typography.letterSpacing.normal,
  },
});
