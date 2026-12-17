import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

import type { FloristDemo } from '../data/homeDemoData';

type FloristSectionProps = {
  florist: FloristDemo | null;
};

export function FloristSection({ florist }: FloristSectionProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Typography style={styles.heading}>Conheça floriculturas</Typography>
        <Typography style={styles.seeAll}>Ver todas</Typography>
      </View>

      {florist ? (
        <>
          <Card style={styles.floristCard}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={styles.floristIcon}>
              <SymbolView
                name={{ ios: 'house.fill', android: 'home_and_garden', web: 'home_and_garden' }}
                size={28}
                tintColor={colors.green[600]}
              />
            </View>

            <View style={styles.floristDetails}>
              <Typography style={styles.floristName}>{florist.name}</Typography>
              <View style={styles.locationRow}>
                <SymbolView
                  name={{
                    ios: 'mappin.and.ellipse',
                    android: 'location_on',
                    web: 'location_on',
                  }}
                  size={16}
                  tintColor={colors.green[600]}
                />
                <Typography style={styles.location}>{florist.locationLabel}</Typography>
              </View>
            </View>

            <View
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={styles.arrowContainer}>
              <SymbolView
                name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }}
                size={24}
                tintColor={colors.green[600]}
              />
            </View>
          </Card>

          <Typography style={styles.disclosure}>{florist.disclosureLabel}</Typography>
        </>
      ) : (
        <Card style={styles.emptyCard}>
          <Typography color="textSecondary" style={styles.emptyText}>
            Nenhuma floricultura em destaque disponível no momento.
          </Typography>
        </Card>
      )}
    </View>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
  section: {
    marginTop: 20,
  },
  headingRow: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: typography.fontSize.lg * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  seeAll: {
    color: colors.green[600],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.2,
    letterSpacing: typography.letterSpacing.normal,
  },
  floristCard: {
    width: '100%',
    height: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    borderRadius: radius.xl,
    backgroundColor: isDark ? colors.semantic.surfaceSecondary : colors.semantic.surface,
  },
  floristIcon: {
    width: 52,
    height: 52,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.green[100],
  },
  floristDetails: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  floristName: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  location: {
    color: colors.neutral.gray600,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.5,
    letterSpacing: typography.letterSpacing.normal,
  },
  arrowContainer: {
    width: 36,
    height: 36,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.green[100],
  },
  disclosure: {
    marginTop: 8,
    color: colors.neutral.gray600,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
    lineHeight: typography.fontSize.xs * 1.5,
    letterSpacing: typography.letterSpacing.normal,
  },
  emptyCard: {
    marginTop: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  emptyText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.5,
  },
});
