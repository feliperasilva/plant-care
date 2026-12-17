import { forwardRef } from 'react';
import type { ComponentRef } from 'react';
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
} from 'expo-router/ui';
import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView } from 'expo-symbols';
import { Pressable, View, StyleSheet } from 'react-native';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

import { ExternalLink } from './external-link';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild style={styles.hiddenTabList}>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>Explore</TabButton>
          </TabTrigger>
          <TabTrigger name="explore-empty" href="/explore-empty" asChild>
            <TabButton>Explore Empty</TabButton>
          </TabTrigger>
          <TabTrigger name="login" href="/login" asChild>
            <TabButton>Login</TabButton>
          </TabTrigger>
          <TabTrigger name="register" href="/register" asChild>
            <TabButton>Register</TabButton>
          </TabTrigger>
          <TabTrigger name="forgot-password" href="/forgot-password" asChild>
            <TabButton>Forgot Password</TabButton>
          </TabTrigger>
          <TabTrigger name="reset-password" href="/reset-password" asChild>
            <TabButton>Reset Password</TabButton>
          </TabTrigger>
          <TabTrigger name="reminder" href="/reminder" asChild>
            <TabButton>Reminder</TabButton>
          </TabTrigger>
          <TabTrigger name="reminders" href="/reminders" asChild>
            <TabButton>Reminders</TabButton>
          </TabTrigger>
          <TabTrigger name="add-plant" href="/add-plant" asChild>
            <TabButton>Add Plant</TabButton>
          </TabTrigger>
          <TabTrigger name="plants" href="/plants" asChild>
            <TabButton>My Plants</TabButton>
          </TabTrigger>
          <TabTrigger name="plant-detail" href="/plant-detail" asChild>
            <TabButton>Plant Detail</TabButton>
          </TabTrigger>
          <TabTrigger name="add-evolution" href="/add-evolution" asChild>
            <TabButton>Add Evolution</TabButton>
          </TabTrigger>
          <TabTrigger name="weather" href="/weather" asChild>
            <TabButton>Weather</TabButton>
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton>Profile</TabButton>
          </TabTrigger>
          <TabTrigger name="edit-profile" href="/edit-profile" asChild>
            <TabButton>Edit Profile</TabButton>
          </TabTrigger>
          <TabTrigger name="help-center" href="/help-center" asChild>
            <TabButton>Help Center</TabButton>
          </TabTrigger>
          <TabTrigger name="onboarding" href="/onboarding" asChild>
            <TabButton>Onboarding</TabButton>
          </TabTrigger>
          <TabTrigger name="splash" href="/splash" asChild>
            <TabButton>Splash</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'>;

export const TabButton = forwardRef<ComponentRef<typeof Pressable>, TabButtonProps>(
  function TabButton({ children, isFocused, style, ...props }, ref) {
    return (
      <Pressable
        {...props}
        ref={ref}
        style={(state) => [
          typeof style === 'function' ? style(state) : style,
          state.pressed && styles.pressed,
        ]}>
        <ThemedView
          type={isFocused ? 'backgroundSelected' : 'backgroundElement'}
          style={styles.tabButtonView}>
          <ThemedText type="small" themeColor={isFocused ? 'text' : 'textSecondary'}>
            {children}
          </ThemedText>
        </ThemedView>
      </Pressable>
    );
  }
);

export function CustomTabList({ style, ...props }: TabListProps) {
  const colors = Colors.light;

  return (
    <View {...props} style={[styles.tabListContainer, style]}>
      <ThemedView type="backgroundElement" style={styles.innerContainer}>
        <ThemedText type="smallBold" style={styles.brandText}>
          Expo Starter
        </ThemedText>

        {props.children}

        <ExternalLink href="https://docs.expo.dev" asChild>
          <Pressable style={styles.externalPressable}>
            <ThemedText type="link">Docs</ThemedText>
            <SymbolView
              tintColor={colors.text}
              name={{ ios: 'arrow.up.right.square', web: 'link' }}
              size={12}
            />
          </Pressable>
        </ExternalLink>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    padding: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  hiddenTabList: {
    display: 'none',
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.five,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
  },
  brandText: {
    marginRight: 'auto',
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  externalPressable: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.one,
    marginLeft: Spacing.three,
  },
});
