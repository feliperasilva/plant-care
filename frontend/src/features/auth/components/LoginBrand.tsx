import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, typography } from '@/theme';

type LoginBrandProps = {
  scale?: number;
  style?: StyleProp<ViewStyle>;
};

export function LoginBrand({ scale = 1, style }: LoginBrandProps) {
  const width = 180 * scale;
  const height = 103 * scale;

  return (
    <View
      accessible
      accessibilityLabel="PlantCare"
      style={[styles.container, { width, height }, style]}>
      <View
        style={[
          styles.composition,
          {
            left: (width - 180) / 2,
            top: (height - 103) / 2,
            transform: [{ scale }],
          },
        ]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    marginBottom: 51,
  },
  composition: {
    position: 'absolute',
    width: 180,
    height: 103,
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
