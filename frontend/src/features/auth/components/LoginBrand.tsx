import { useMemo } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, typography, useAppTheme } from '@/theme';

type LoginBrandProps = {
  scale?: number;
  style?: StyleProp<ViewStyle>;
};

export function LoginBrand({ scale = 1, style }: LoginBrandProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const symbolHeight = Math.round(76 * scale);
  const symbolWidth = Math.round(symbolHeight * (232 / 304));

  return (
    <View
      accessible
      accessibilityLabel="PlantCare"
      style={[styles.container, style]}>
      <Image
        accessibilityElementsHidden
        contentFit="contain"
        importantForAccessibility="no"
        source={
          isDark
            ? require('@/assets/images/brand/Símbolo de duas folhas.png')
            : require('@/assets/images/brand/plantcare-symbol.png')
        }
        style={{ width: symbolWidth, height: symbolHeight }}
      />
      <Typography
        accessibilityElementsHidden
        allowFontScaling={false}
        importantForAccessibility="no"
        style={[
          styles.name,
          {
            fontSize: typography.fontSize['2xl'] * scale,
            lineHeight: 31.2 * scale,
            marginTop: -4 * scale,
          },
        ]}>
        PlantCare
      </Typography>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    container: {
      alignSelf: 'center',
      alignItems: 'center',
      marginBottom: 51,
    },
    name: {
      color: colors.green[800],
      fontFamily: typography.fontFamily.semibold,
      letterSpacing: typography.letterSpacing.normal,
      textAlign: 'center',
    },
  });
