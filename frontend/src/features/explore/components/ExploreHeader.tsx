import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

interface ExploreHeaderProps {
  searchQuery?: string;
  onChangeSearchQuery?: (text: string) => void;
  searchEditable?: boolean;
}

export function ExploreHeader({
  searchQuery = '',
  onChangeSearchQuery,
  searchEditable = true,
}: ExploreHeaderProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.navigate('/');
  };

  return (
    <>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Voltar para a Home"
          accessibilityRole="button"
          hitSlop={8}
          onPress={handleBack}
          style={styles.backButton}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={22}
            tintColor={colors.green[800]}
          />
        </Pressable>
        <Typography accessibilityRole="header" style={styles.pageTitle}>
          Floriculturas
        </Typography>
      </View>

      <Typography color="textSecondary" style={styles.subtitle}>
        Encontre lojas e descubra seus produtos
      </Typography>

      <View style={styles.searchContainer}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          size={18}
          tintColor={colors.green[800]}
        />
        <TextInput
          accessibilityLabel="Buscar floricultura pelo nome"
          autoCapitalize="none"
          autoCorrect={false}
          editable={searchEditable}
          onChangeText={onChangeSearchQuery}
          placeholder="Buscar floricultura pelo nome"
          placeholderTextColor={colors.semantic.textMuted}
          returnKeyType="search"
          style={styles.searchInput}
          value={searchQuery}
        />
        {searchEditable && searchQuery.length > 0 && onChangeSearchQuery ? (
          <Pressable
            accessibilityLabel="Limpar busca"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => onChangeSearchQuery('')}
            style={styles.clearButton}>
            <SymbolView
              name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
              size={18}
              tintColor={colors.semantic.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
    </>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  header: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  pageTitle: {
    marginLeft: 8,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: typography.letterSpacing.normal,
  },
  subtitle: {
    marginTop: 8,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: typography.letterSpacing.normal,
  },
  searchContainer: {
    marginTop: 16,
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    paddingVertical: 12,
  },
  clearButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
