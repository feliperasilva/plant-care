import { useMemo } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

import type { SponsoredProductDemo } from '../data/homeDemoData';

type SponsoredProductSectionProps = {
  product: SponsoredProductDemo;
};

export function SponsoredProductSection({
  product,
}: SponsoredProductSectionProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.section}>
      <Typography style={styles.heading}>Recomendado para seu jardim</Typography>
      <Typography style={styles.advertisingLabel}>PUBLICIDADE</Typography>

      <Card style={styles.productCard}>
        <View style={styles.productRow}>
          <Image
            accessibilityLabel={`Imagem demonstrativa: ${product.productName}`}
            contentFit="cover"
            source={product.imageSource}
            style={styles.productImage}
          />
          <View style={styles.productDetails}>
            <Typography numberOfLines={2} style={styles.productName}>
              {product.productName}
            </Typography>
            <View style={styles.partnerRow}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={styles.partnerBadge}>
                <Typography style={styles.partnerBadgeLabel}>
                  {product.partnerBadgeLabel}
                </Typography>
              </View>
              <Typography numberOfLines={1} style={styles.partnerName}>
                {product.partnerName}
              </Typography>
            </View>
          </View>
        </View>

        <Typography numberOfLines={2} style={styles.description}>
          {product.description}
        </Typography>

        <View style={styles.footer}>
          <Typography numberOfLines={1} style={styles.price}>
            {product.priceLabel}
          </Typography>
          <View style={styles.productAction}>
            <Typography style={styles.productActionLabel}>
              Conhecer produto
            </Typography>
          </View>
        </View>
      </Card>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  section: {
    marginTop: 20,
  },
  heading: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: typography.fontSize.lg * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  advertisingLabel: {
    marginTop: 4,
    color: colors.neutral.gray600,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.xs,
    lineHeight: typography.fontSize.xs * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  productCard: {
    width: '100%',
    height: 226,
    marginTop: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  productRow: {
    height: 100,
    flexDirection: 'row',
    gap: 12,
  },
  productImage: {
    width: '31.6%',
    maxWidth: 100,
    maxHeight: 100,
    aspectRatio: 1,
    alignSelf: 'center',
    flexGrow: 0,
    flexShrink: 0,
    minWidth: 0,
    borderRadius: 10,
  },
  productDetails: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: 10,
  },
  productName: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  partnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  partnerBadge: {
    width: 24,
    height: 24,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.green[100],
  },
  partnerBadgeLabel: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.xs,
    lineHeight: typography.fontSize.xs * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  partnerName: {
    flexShrink: 1,
    color: colors.neutral.gray600,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.5,
    letterSpacing: typography.letterSpacing.normal,
  },
  description: {
    marginTop: 10,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.5,
    letterSpacing: typography.letterSpacing.normal,
  },
  footer: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
  },
  price: {
    flexShrink: 0,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: typography.fontSize.lg * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  productAction: {
    width: 166,
    height: 44,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
  },
  productActionLabel: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.2,
    letterSpacing: typography.letterSpacing.normal,
  },
});
