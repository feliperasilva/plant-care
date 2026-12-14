import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { colors, radius, spacing, typography } from '@/theme';

type HomeHeaderProps = {
  greetingName: string;
};

type QuickMenuRoute = '/reminders' | '/reminder' | '/explore';

interface QuickMenuItem {
  id: string;
  label: string;
  route: QuickMenuRoute;
  iosSymbol: 'bell.badge' | 'plus.circle' | 'safari';
  materialSymbol: 'notifications_active' | 'add_circle_outline' | 'explore';
}

const QUICK_MENU_ITEMS: readonly QuickMenuItem[] = [
  {
    id: 'saved-reminders',
    label: 'Lembretes salvos',
    route: '/reminders',
    iosSymbol: 'bell.badge',
    materialSymbol: 'notifications_active',
  },
  {
    id: 'new-reminder',
    label: 'Definir lembrete',
    route: '/reminder',
    iosSymbol: 'plus.circle',
    materialSymbol: 'add_circle_outline',
  },
  {
    id: 'explore',
    label: 'Explorar',
    route: '/explore',
    iosSymbol: 'safari',
    materialSymbol: 'explore',
  },
];

export function HomeHeader({ greetingName }: HomeHeaderProps) {
  const router = useRouter();
  const { isAuthenticated, logout } = useAuth();
  const [menuVisible, setMenuVisible] = useState(false);

  const handleNavigate = (route: QuickMenuRoute) => {
    setMenuVisible(false);
    router.navigate(route);
  };

  const handleAuthAction = async () => {
    setMenuVisible(false);
    if (isAuthenticated) {
      await logout();
      return;
    }
    router.navigate('/login');
  };

  return (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <Image
          accessibilityLabel="PlantCare"
          contentFit="contain"
          source={require('@/assets/images/brand/plantcare-logo.svg')}
          style={styles.brandSignature}
        />

        <Pressable
          accessibilityLabel="Abrir menu de acesso rápido"
          accessibilityRole="button"
          onPress={() => setMenuVisible(true)}
          style={styles.menuButton}>
          <SymbolView
            name={{ ios: 'line.3.horizontal', android: 'menu', web: 'menu' }}
            size={22}
            tintColor={colors.semantic.actionPrimary}
          />
        </Pressable>
      </View>

      <Typography style={styles.greeting}>Bom dia, {greetingName}!</Typography>
      <Typography color="textSecondary" style={styles.welcomeMessage}>
        Vamos cuidar das suas plantas?
      </Typography>

      <Modal
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
        transparent
        visible={menuVisible}>
        <Pressable onPress={() => setMenuVisible(false)} style={styles.backdrop}>
          <Pressable onPress={(event) => event.stopPropagation()} style={styles.menuPopover}>
            {QUICK_MENU_ITEMS.map((item) => (
              <Pressable
                accessibilityRole="button"
                key={item.id}
                onPress={() => handleNavigate(item.route)}
                style={[styles.menuItem, styles.menuItemDivider]}>
                <SymbolView
                  name={{
                    ios: item.iosSymbol,
                    android: item.materialSymbol,
                    web: item.materialSymbol,
                  }}
                  size={18}
                  tintColor={colors.semantic.actionPrimary}
                />
                <Typography style={styles.menuItemLabel}>{item.label}</Typography>
              </Pressable>
            ))}

            <Pressable
              accessibilityRole="button"
              onPress={() => void handleAuthAction()}
              style={styles.menuItem}>
              <SymbolView
                name={
                  isAuthenticated
                    ? {
                        ios: 'rectangle.portrait.and.arrow.right',
                        android: 'logout',
                        web: 'logout',
                      }
                    : {
                        ios: 'person.circle',
                        android: 'account_circle',
                        web: 'account_circle',
                      }
                }
                size={18}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuItemLabel}>
                {isAuthenticated ? 'Sair' : 'Entrar'}
              </Typography>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
  },
  brandRow: {
    height: 105,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandSignature: {
    width: 132,
    height: 105,
  },
  menuButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.gray300,
    borderRadius: radius.lg,
    backgroundColor: colors.neutral.gray100,
  },
  greeting: {
    marginTop: 12,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: typography.fontSize['2xl'] * 1.3,
    letterSpacing: typography.letterSpacing.normal,
  },
  welcomeMessage: {
    marginTop: spacing.xs * 2,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * typography.lineHeight.normal,
    letterSpacing: typography.letterSpacing.normal,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 27, 0.16)',
    alignItems: 'flex-end',
    paddingTop: 64,
    paddingRight: spacing.lg,
  },
  menuPopover: {
    width: 224,
    backgroundColor: colors.semantic.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  menuItem: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  menuItemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  menuItemLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
});
