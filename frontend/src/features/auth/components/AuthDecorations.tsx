import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Keyboard, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type AuthDecorationsProps = {
  isKeyboardVisible?: boolean;
  variant: 'login' | 'register';
};

/**
 * Translucent botanical branches anchored at top-right and bottom-left,
 * layered for depth while respecting Android safe areas, keyboard state, and form clearance.
 */
export function AuthDecorations({ isKeyboardVisible = false, variant }: AuthDecorationsProps) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const isKeyboardActive = isKeyboardVisible || keyboardOpen;
  const usableHeight = Math.max(0, height - insets.top - insets.bottom);
  const isLogin = variant === 'login';

  const widthScale = width / 390;
  const heightScale = Math.max(0, (usableHeight - (isLogin ? 100 : 140)) / (isLogin ? 660 : 680));
  const rawTopScale = Math.min(1.04, Math.max(0.48, Math.min(widthScale, heightScale)));
  const topScale = isLogin ? rawTopScale : rawTopScale * 0.78;

  const isVeryCompact = usableHeight < (isLogin ? 580 : 620);
  const isCompact = usableHeight < (isLogin ? 650 : 710);

  const topOpacity = isKeyboardActive
    ? 0.18
    : isVeryCompact
      ? isLogin
        ? 0.42
        : 0.28
      : isCompact
        ? isLogin
          ? 0.72
          : 0.56
        : isLogin
          ? 1
          : 0.88;

  const bottomThreshold = isLogin ? 695 : 795;
  const bottomFadeRange = 55;
  const bottomFactor = isKeyboardActive
    ? 0
    : Math.min(1, Math.max(0, (usableHeight - bottomThreshold) / bottomFadeRange));
  const bottomOpacity = bottomFactor * (isLogin ? 0.92 : 0.72);
  const bottomScale = isLogin
    ? Math.min(1.0, Math.max(0.68, Math.min(widthScale, usableHeight / 760)))
    : Math.min(0.84, Math.max(0.58, Math.min(widthScale * 0.9, usableHeight / 840)));

  return (
    <View pointerEvents="none" style={styles.container}>
      <Image
        accessibilityElementsHidden
        contentFit="contain"
        importantForAccessibility="no"
        source={require('@/assets/images/login/Folhagem · copa superior.png')}
        style={[
          styles.topRightBranch,
          {
            top: insets.top - Math.round((isLogin ? 18 : 22) * topScale),
            right: Math.round((isLogin ? 24 : 14) * topScale),
            width: Math.round((isLogin ? 96 : 82) * topScale),
            height: Math.round((isLogin ? 112 : 96) * topScale),
            opacity: topOpacity * (isLogin ? 0.4 : 0.3),
            transform: [{ rotate: isLogin ? '-18deg' : '-14deg' }],
          },
        ]}
      />

      <Image
        accessibilityElementsHidden
        contentFit="contain"
        importantForAccessibility="no"
        source={require('@/assets/images/login/Folhagem · copa superior.png')}
        style={[
          styles.topRightBranch,
          {
            top: insets.top - Math.round((1 - topScale) * (isLogin ? 14 : 20)) - (isLogin ? 0 : 6),
            right: isLogin ? -2 : -8,
            width: Math.round((isLogin ? 164 : 150) * topScale),
            height: Math.round((isLogin ? 191 : 175) * topScale),
            opacity: topOpacity,
          },
        ]}
      />

      {bottomOpacity > 0 ? (
        <>
          <Image
            accessibilityElementsHidden
            contentFit="contain"
            importantForAccessibility="no"
            source={require('@/assets/images/login/Folhagem · brotos na base.png')}
            style={[
              styles.bottomLeftBranch,
              {
                bottom: insets.bottom + Math.round((isLogin ? 8 : 6) * bottomScale),
                left: isLogin ? -16 : -20,
                width: Math.round((isLogin ? 150 : 126) * bottomScale),
                height: Math.round((isLogin ? 62 : 52) * bottomScale),
                opacity: bottomOpacity * (isLogin ? 0.4 : 0.3),
                transform: [{ rotate: isLogin ? '-14deg' : '-12deg' }],
              },
            ]}
          />

          <Image
            accessibilityElementsHidden
            contentFit="contain"
            importantForAccessibility="no"
            source={require('@/assets/images/login/Folhagem · brotos na base.png')}
            style={[
              styles.bottomLeftBranch,
              {
                bottom: insets.bottom - (isLogin ? 2 : 6),
                left: isLogin ? -4 : -12,
                width: Math.round((isLogin ? 240 : 208) * bottomScale),
                height: Math.round((isLogin ? 98 : 85) * bottomScale),
                opacity: bottomOpacity,
              },
            ]}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  topRightBranch: {
    position: 'absolute',
    right: 0,
  },
  bottomLeftBranch: {
    position: 'absolute',
    left: 0,
  },
});
