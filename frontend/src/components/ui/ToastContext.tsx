import { SymbolView } from 'expo-symbols';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastOptions {
  type: ToastType;
  message: string;
  durationMs?: number;
  dismissible?: boolean;
}

interface ActiveToast {
  id: number;
  type: ToastType;
  message: string;
  durationMs: number;
  dismissible: boolean;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  hideToast: () => void;
}

const DEFAULT_DURATION_MS = 3500;

const getToastVariants = (
  colors: AppColors
): Record<
  ToastType,
  {
    backgroundColor: string;
    borderColor: string;
    iconColor: string;
    textColor: string;
    iconName: { ios: 'checkmark.circle.fill' | 'exclamationmark.circle.fill' | 'info.circle.fill'; android: 'check_circle' | 'error' | 'info'; web: 'check_circle' | 'error' | 'info' };
  }
> => ({
  success: {
    backgroundColor: colors.success[50],
    borderColor: colors.green[200],
    iconColor: colors.semantic.actionPrimary,
    textColor: colors.green[900],
    iconName: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  },
  error: {
    backgroundColor: colors.error[50],
    borderColor: colors.error[100],
    iconColor: colors.error[700],
    textColor: colors.error[700],
    iconName: { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' },
  },
  info: {
    backgroundColor: colors.info[50],
    borderColor: colors.info[100],
    iconColor: colors.info[700],
    textColor: colors.info[700],
    iconName: { ios: 'info.circle.fill', android: 'info', web: 'info' },
  },
});

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const nextIdRef = useRef(1);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  const showToast = useCallback((options: ToastOptions) => {
    const trimmedMessage = options.message.trim();
    if (!trimmedMessage) {
      return;
    }

    const id = nextIdRef.current++;
    setToast({
      id,
      type: options.type,
      message: trimmedMessage,
      durationMs: options.durationMs ?? DEFAULT_DURATION_MS,
      dismissible: options.dismissible ?? true,
    });
  }, []);

  useEffect(() => {
    if (!toast || toast.durationMs <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, toast.durationMs);

    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, hideToast }),
    [showToast, hideToast]
  );

  const variant = toast ? getToastVariants(colors)[toast.type] : null;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && variant ? (
        <View
          pointerEvents="box-none"
          style={[styles.viewport, { top: Math.max(spacing.md, insets.top + spacing.sm) }]}>
          <Animated.View
            accessibilityLiveRegion="polite"
            accessibilityRole={toast.type === 'error' ? 'alert' : 'summary'}
            entering={FadeInUp.duration(220)}
            exiting={FadeOutUp.duration(180)}
            key={toast.id}
            style={[
              styles.toast,
              {
                backgroundColor: variant.backgroundColor,
                borderColor: variant.borderColor,
              },
            ]}>
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={variant.iconName}
              size={20}
              tintColor={variant.iconColor}
            />
            <Typography style={[styles.message, { color: variant.textColor }]} variant="bodySmall">
              {toast.message}
            </Typography>
            {toast.dismissible ? (
              <Pressable
                accessibilityLabel="Fechar notificação"
                accessibilityRole="button"
                hitSlop={8}
                onPress={hideToast}
                style={styles.closeButton}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{ ios: 'xmark', android: 'close', web: 'close' }}
                  size={16}
                  tintColor={variant.iconColor}
                />
              </Pressable>
            ) : null}
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider.');
  }

  return context;
}

const styles = StyleSheet.create({
  viewport: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 2000,
  },
  toast: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  message: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 19,
  },
  closeButton: {
    padding: spacing.xs,
    borderRadius: radius.full,
  },
});
