import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { type AppColors, spacing, useAppTheme } from '@/theme';

import { AddPlantButton } from './components/AddPlantButton';
import { FloristSection } from './components/FloristSection';
import { GardenSummaryCard } from './components/GardenSummaryCard';
import { HomeBottomNavigation } from './components/HomeBottomNavigation';
import { HomeHeader } from './components/HomeHeader';
import { TodayCareSection } from './components/TodayCareSection';
import { WeatherPreviewCard } from './components/WeatherPreviewCard';
import { useHomeData } from './useHomeData';

export function HomeScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isRestoring, user } = useAuth();
  const { data, isLoading, isRefreshing, errorMessage, refresh } = useHomeData();
  const hasMountedFocusRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!hasMountedFocusRef.current) {
        hasMountedFocusRef.current = true;
        return;
      }
      refresh();
    }, [refresh])
  );

  useEffect(() => {
    if (!isRestoring && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isRestoring]);

  const fallbackName = user?.clientProfile?.name ?? user?.florist?.name ?? 'Visitante';

  if (isRestoring || (isLoading && !data)) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: Math.max(44, insets.top) }]}>
        <ActivityIndicator color={colors.semantic.actionPrimary} size="large" />
        <Typography color="textSecondary" style={styles.statusText}>
          Carregando seu jardim...
        </Typography>
      </View>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (errorMessage && !data) {
    return (
      <View style={[styles.screen, { paddingTop: Math.max(44, insets.top) }]}>
        <HomeHeader greetingName={fallbackName} />
        <View style={[styles.centered, styles.errorContainer]}>
          <Typography color="textSecondary" style={styles.errorText}>
            {errorMessage}
          </Typography>
          <Button onPress={refresh} style={styles.retryButton} title="Tentar novamente" />
        </View>
        <HomeBottomNavigation bottomInset={insets.bottom} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: Math.max(44, insets.top) }]}>
      <HomeHeader greetingName={data?.greetingName ?? fallbackName} />
      <View style={styles.bodyContainer}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              colors={[colors.semantic.actionPrimary]}
              onRefresh={refresh}
              refreshing={isRefreshing}
              tintColor={colors.semantic.actionPrimary}
            />
          }
          style={styles.scrollView}>
          {data && (
            <>
              <GardenSummaryCard
                plantsCount={data.plantsCount}
                tasksTodayCount={data.tasksTodayCount}
              />
              <TodayCareSection
                careTasks={data.careTasks}
                pendingTasksLabel={data.pendingTasksLabel}
              />
              <FloristSection florist={data.florist} />
              <WeatherPreviewCard weather={data.weather} />
            </>
          )}
        </ScrollView>
        <View pointerEvents="box-none" style={styles.floatingAction}>
          <AddPlantButton />
        </View>
      </View>
      <HomeBottomNavigation bottomInset={insets.bottom} />
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    marginTop: spacing.md,
  },
  errorContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 180,
  },
  bodyContainer: {
    flex: 1,
    position: 'relative',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: spacing.lg,
    paddingBottom: 88,
  },
  floatingAction: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.md,
    zIndex: 20,
  },
});
