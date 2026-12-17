import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import { HELP_CENTER_FAQS } from './helpCenterData';

export function HelpCenterScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(HELP_CENTER_FAQS[0]?.id ?? null);

  const filteredFaqs = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) {
      return HELP_CENTER_FAQS;
    }

    return HELP_CENTER_FAQS.filter(
      (item) =>
        item.question.toLowerCase().includes(normalized) ||
        item.answer.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized)
    );
  }, [searchQuery]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/profile');
  };

  const handleToggleFaq = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  const handleContactSupport = () => {
    showToast({
      type: 'info',
      message: 'Suporte disponível pelo e-mail suporte@plantcare.app.',
      durationMs: 4000,
    });
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        bounces={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(44, insets.top),
            paddingBottom: Math.max(32, insets.bottom + 24),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.innerContainer}>
          <View style={styles.headerRow}>
            <Pressable
              accessibilityLabel="Voltar para o perfil"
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
            <Typography accessibilityRole="header" style={styles.headerTitle}>
              Central de ajuda
            </Typography>
          </View>

          <Typography color="textSecondary" style={styles.subtitle}>
            Tire suas dúvidas sobre cuidados, lembretes, clima e sua conta.
          </Typography>

          <View style={styles.searchContainer}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              size={18}
              tintColor={colors.green[800]}
            />
            <TextInput
              accessibilityLabel="Buscar dúvida ou assunto"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setSearchQuery}
              placeholder="Buscar dúvida ou assunto"
              placeholderTextColor={colors.semantic.textMuted}
              returnKeyType="search"
              style={styles.searchInput}
              value={searchQuery}
            />
            {searchQuery.length > 0 ? (
              <Pressable
                accessibilityLabel="Limpar busca"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setSearchQuery('')}
                style={styles.clearButton}>
                <SymbolView
                  name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
                  size={18}
                  tintColor={colors.semantic.textMuted}
                />
              </Pressable>
            ) : null}
          </View>

          <Typography style={styles.sectionTitle}>Perguntas frequentes</Typography>

          {filteredFaqs.length === 0 ? (
            <View style={styles.emptyCard}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={styles.emptyIconContainer}>
                <SymbolView
                  name={{ ios: 'questionmark.circle', android: 'help_outline', web: 'help_outline' }}
                  size={22}
                  tintColor={colors.semantic.actionPrimary}
                />
              </View>
              <Typography style={styles.emptyTitle}>Nenhum tópico encontrado</Typography>
              <Typography color="textSecondary" style={styles.emptyDescription}>
                Tente buscar por outra palavra-chave ou limpe o filtro acima.
              </Typography>
            </View>
          ) : (
            <View style={styles.groupCard}>
              {filteredFaqs.map((item, index) => {
                const isExpanded = expandedId === item.id;
                const isLast = index === filteredFaqs.length - 1;

                return (
                  <View key={item.id} style={!isLast ? styles.rowDivider : undefined}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isExpanded }}
                      onPress={() => handleToggleFaq(item.id)}
                      style={styles.faqHeaderRow}>
                      <View style={styles.faqTitleColumn}>
                        <Typography style={styles.faqCategory}>{item.category}</Typography>
                        <Typography style={styles.faqQuestion}>{item.question}</Typography>
                      </View>
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={
                          isExpanded
                            ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' }
                            : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }
                        }
                        size={18}
                        tintColor={colors.semantic.textMuted}
                      />
                    </Pressable>

                    {isExpanded ? (
                      <View style={styles.faqAnswerContainer}>
                        <Typography color="textSecondary" style={styles.faqAnswer}>
                          {item.answer}
                        </Typography>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}

          <Typography style={styles.sectionTitle}>Ainda precisa de ajuda?</Typography>
          <View style={styles.supportCard}>
            <View style={styles.supportInfoRow}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={styles.supportIconContainer}>
                <SymbolView
                  name={{ ios: 'envelope.fill', android: 'mail', web: 'mail' }}
                  size={20}
                  tintColor={colors.semantic.actionPrimary}
                />
              </View>
              <View style={styles.supportTextColumn}>
                <Typography style={styles.supportTitle}>Falar com o suporte</Typography>
                <Typography color="textSecondary" style={styles.supportDescription}>
                  Envie dúvidas, sugestões ou relate problemas pelo e-mail de atendimento.
                </Typography>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={handleContactSupport}
              style={styles.supportButton}>
              <Typography style={styles.supportButtonText}>suporte@plantcare.app</Typography>
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 640,
  },
  headerRow: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 36,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    marginLeft: spacing.xs,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  searchContainer: {
    marginTop: spacing.md,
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
  sectionTitle: {
    marginTop: spacing.lg,
    marginBottom: spacing.xs + 2,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  groupCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    overflow: 'hidden',
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  faqHeaderRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqTitleColumn: {
    flex: 1,
    gap: 3,
  },
  faqCategory: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.xs,
  },
  faqQuestion: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.base,
    lineHeight: 21,
  },
  faqAnswerContainer: {
    paddingHorizontal: spacing.md,
    paddingBottom: 14,
  },
  faqAnswer: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
  emptyCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.green[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    textAlign: 'center',
  },
  emptyDescription: {
    marginTop: 6,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    textAlign: 'center',
  },
  supportCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: spacing.md,
    gap: 14,
  },
  supportInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  supportIconContainer: {
    width: 42,
    height: 42,
    borderRadius: radius.lg,
    backgroundColor: colors.green[100],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  supportTextColumn: {
    flex: 1,
    gap: 3,
  },
  supportTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.base,
  },
  supportDescription: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
  supportButton: {
    minHeight: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  supportButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
});
