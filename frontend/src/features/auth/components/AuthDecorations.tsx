import { Image } from 'expo-image';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

type AuthDecorationsProps = {
  isKeyboardVisible: boolean;
  variant: 'login' | 'register';
};

export function AuthDecorations({ isKeyboardVisible, variant }: AuthDecorationsProps) {
  const { height, width } = useWindowDimensions();
  const scale = Math.min(1, width / 390, height / 844);
  const bottomOpacity = Math.min(1, Math.max(0, (height - 800) / 44));
  const shouldShowBottomLeaves = !isKeyboardVisible && bottomOpacity > 0;
  const opacity = isKeyboardVisible
    ? 0.2
    : height < 700
      ? 0.2
      : height < 760
        ? 0.35
        : height < 820
          ? 0.65
          : 1;
  const isLogin = variant === 'login';

  return (
    <View pointerEvents="none" style={styles.container}>
      <View
        style={[
          styles.topLeaves,
          isLogin ? styles.loginTopLeaves : styles.registerTopLeaves,
          {
            width: (isLogin ? 177 : 145) * scale,
            height: (isLogin ? 173 : 221) * scale,
            opacity,
            top: isLogin ? 2 * scale : 0,
            left: isLogin ? -11 * scale : undefined,
            right: isLogin ? undefined : -16 * scale,
          },
        ]}>
        <Image
          accessibilityElementsHidden
          contentFit="cover"
          importantForAccessibility="no"
          source={require('@/assets/images/login/login-leaves.png')}
          style={[styles.image, isLogin && styles.loginTopImage]}
        />
      </View>
      {shouldShowBottomLeaves && (
        <Image
          accessibilityElementsHidden
          contentFit="cover"
          contentPosition={isLogin ? 'bottom' : undefined}
          importantForAccessibility="no"
          source={require('@/assets/images/login/login-leaves.png')}
          style={[
            styles.bottomLeaves,
            isLogin ? styles.loginBottomLeaves : styles.registerBottomLeaves,
            {
              width: (isLogin ? 199 : 129) * scale,
              height: (isLogin ? 138 : 124) * scale,
              opacity: bottomOpacity,
            },
          ]}
        />
      )}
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
  },
  topLeaves: {
    position: 'absolute',
  },
  loginTopLeaves: {
    transform: [{ rotate: '90deg' }],
  },
  registerTopLeaves: {
    transform: [{ scaleY: -1 }],
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loginTopImage: {
    transform: [{ scaleX: -1 }],
  },
  bottomLeaves: {
    position: 'absolute',
  },
  loginBottomLeaves: {
    right: 0,
    bottom: 0,
  },
  registerBottomLeaves: {
    bottom: 0,
    left: 0,
    transform: [{ scaleX: -1 }],
  },
});
