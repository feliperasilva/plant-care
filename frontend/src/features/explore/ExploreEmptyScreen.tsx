import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { colors, spacing } from '@/theme';

import { ExploreHeader } from './components/ExploreHeader';
import { FloristsEmptyState } from './components/FloristsEmptyState';

export function ExploreEmptyScreen() {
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
});
