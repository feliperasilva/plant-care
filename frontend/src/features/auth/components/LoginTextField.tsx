import { forwardRef, useMemo, useState } from 'react';
import type { ComponentProps, ComponentRef } from 'react';
import { SymbolView } from 'expo-symbols';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

type LoginTextFieldProps = Pick<
  TextInputProps,
  | 'autoCapitalize'
  | 'autoComplete'
  | 'autoCorrect'
  | 'keyboardType'
  | 'onSubmitEditing'
  | 'returnKeyType'
  | 'secureTextEntry'
  | 'textContentType'
> & {
  accessibilityLabel: string;
  contentPaddingHorizontal?: number;
  error?: string | null;
  iconName: NonNullable<ComponentProps<typeof SymbolView>['name']>;
  onChangeText: (value: string) => void;
  placeholder: string;
  showPasswordToggle?: boolean;
  value: string;
};

export const LoginTextField = forwardRef<ComponentRef<typeof TextInput>, LoginTextFieldProps>(
  function LoginTextField(
    {
      accessibilityLabel,
      autoCapitalize,
      autoComplete,
      autoCorrect,
      contentPaddingHorizontal = 16,
      error,
      iconName,
      keyboardType,
      onChangeText,
      onSubmitEditing,
      placeholder,
      returnKeyType,
      showPasswordToggle = true,
      secureTextEntry,
      textContentType,
      value,
    },
    ref
  ) {
    const { colors } = useAppTheme();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const hasError = Boolean(error);

    return (
      <View style={styles.wrapper}>
        <View
          style={[
            styles.container,
            { paddingHorizontal: contentPaddingHorizontal },
            isFocused && !hasError && styles.containerFocused,
            hasError && styles.containerError,
          ]}>
        <SymbolView
          accessibilityElementsHidden
          importantForAccessibility="no"
          name={iconName}
          size={20}
          tintColor={hasError ? colors.error[500] : colors.semantic.actionPrimary}
        />
        <TextInput
          ref={ref}
          accessibilityLabel={accessibilityLabel}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={autoCorrect}
          keyboardType={keyboardType}
          onBlur={() => setIsFocused(false)}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={colors.semantic.textSecondary}
          returnKeyType={returnKeyType}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          selectionColor={colors.semantic.actionPrimary}
          style={styles.input}
          textContentType={textContentType}
          underlineColorAndroid="transparent"
          value={value}
        />
        {secureTextEntry && showPasswordToggle && (
          <Pressable
            accessibilityHint={
              isPasswordVisible ? 'Oculta a senha no campo.' : 'Exibe a senha em texto.'
            }
            accessibilityLabel={isPasswordVisible ? 'Ocultar senha' : 'Mostrar senha'}
            accessibilityRole="button"
            hitSlop={4}
            onPress={() => setIsPasswordVisible((visible) => !visible)}
            style={styles.passwordVisibilityButton}>
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={{
                ios: isPasswordVisible ? 'eye' : 'eye.slash',
                android: isPasswordVisible ? 'visibility' : 'visibility_off',
                web: isPasswordVisible ? 'visibility' : 'visibility_off',
              }}
              size={20}
              tintColor={colors.semantic.actionPrimary}
            />
          </Pressable>
        )}
        </View>
        {error ? (
          <Typography accessibilityRole="alert" style={styles.errorText} variant="caption">
            {error}
          </Typography>
        ) : null}
      </View>
    );
  }
);

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    wrapper: {
      width: '100%',
    },
    container: {
      width: '100%',
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: colors.semantic.border,
      borderRadius: radius.lg,
      backgroundColor: colors.semantic.surfaceSecondary,
    },
    containerFocused: {
      borderColor: colors.semantic.actionPrimary,
      backgroundColor: colors.semantic.surface,
    },
    containerError: {
      borderColor: colors.error[500],
    },
    errorText: {
      marginTop: spacing.xs,
      marginLeft: spacing.xs,
      color: colors.error[700],
      fontFamily: typography.fontFamily.medium,
      fontSize: typography.fontSize.sm,
      lineHeight: 16,
    },
    input: {
      flex: 1,
      minWidth: 0,
      paddingVertical: 0,
      color: colors.semantic.textPrimary,
      fontFamily: typography.fontFamily.regular,
      fontSize: typography.fontSize.base,
      lineHeight: typography.fontSize.base * typography.lineHeight.normal,
      letterSpacing: typography.letterSpacing.normal,
      textAlignVertical: 'center',
      includeFontPadding: false,
    },
    passwordVisibilityButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
