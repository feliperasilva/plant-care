import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

import { AddPlantButton } from './components/AddPlantButton';
import { FloristSection } from './components/FloristSection';
import { GardenSummaryCard } from './components/GardenSummaryCard';
import { HomeBottomNavigation } from './components/HomeBottomNavigation';
import { HomeHeader } from './components/HomeHeader';
import { SponsoredProductSection } from './components/SponsoredProductSection';
import { TodayCareSection } from './components/TodayCareSection';
import { WeatherPreviewCard } from './components/WeatherPreviewCard';
import { homeDemoData } from './data/homeDemoData';

export function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: Math.max(44, insets.top) }]}>
      <HomeHeader greetingName={homeDemoData.greetingName} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}>
        <GardenSummaryCard
          plantsCount={homeDemoData.plantsCount}
          tasksTodayCount={homeDemoData.tasksTodayCount}
        />
        <TodayCareSection
          careTasks={homeDemoData.careTasks}
          pendingTasksLabel={homeDemoData.pendingTasksLabel}
        />
        <FloristSection florist={homeDemoData.florist} />
        <SponsoredProductSection product={homeDemoData.sponsoredProduct} />
        <WeatherPreviewCard weather={homeDemoData.weather} />
        <AddPlantButton />
      </ScrollView>
      <HomeBottomNavigation bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: spacing.lg,
    paddingBottom: 24,
  },
});
