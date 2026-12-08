import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, typography } from '@/theme';

export function AddPlantButton() {
  return (
    <View style={styles.button}>
      <SymbolView
        accessibilityElementsHidden
        importantForAccessibility="no"
        name={{ ios: 'plus', android: 'add', web: 'add' }}
        size={20}
        tintColor={colors.semantic.textInverse}
      />
      <Typography style={styles.label}>Adicionar planta</Typography>
    </View>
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
  label: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.2,
    letterSpacing: typography.letterSpacing.normal,
  },
});
