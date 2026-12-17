import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { type AppColors, spacing, useAppTheme } from '@/theme';

import { ExploreHeader } from './components/ExploreHeader';
import { FloristsEmptyState } from './components/FloristsEmptyState';

export function ExploreEmptyScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <ScrollView
        bounces={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(44, insets.top) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <ExploreHeader searchEditable={false} />
        <FloristsEmptyState />
      </ScrollView>

      <HomeBottomNavigation activeTab="explore" bottomInset={insets.bottom} />
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
});
