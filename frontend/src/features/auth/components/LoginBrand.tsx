import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, typography } from '@/theme';

export function LoginBrand() {
  return (
    <View accessible accessibilityLabel="PlantCare" style={styles.container}>
      <Image
        accessibilityElementsHidden
        contentFit="contain"
        importantForAccessibility="no"
        source={require('@/assets/images/brand/plantcare-symbol.svg')}
        style={styles.symbol}
      />
      <Typography
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.name}>
        PlantCare
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 180,
    height: 103,
    alignSelf: 'center',
    marginBottom: 51,
  },
  symbol: {
    position: 'absolute',
    top: 0,
    left: 66,
    width: 58,
    height: 76,
  },
  name: {
    position: 'absolute',
    top: 72,
    left: 0,
    right: 0,
    height: 31,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: typography.letterSpacing.normal,
    textAlign: 'center',
  },
});
