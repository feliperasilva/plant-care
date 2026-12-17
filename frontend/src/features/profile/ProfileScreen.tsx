import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { toApiError } from '@/services/api/errors';
import {
  changePassword,
  getFollowedFlorists,
  getProfileDetails,
  requestAccountDeletion,
  updateProfilePreferences,
  type FollowedFloristDto,
  type ProfilePreferencesDto,
} from '@/services/profile/profileApi';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import {
  hydrateLocalProfileAvatarUri,
  useLocalProfileAvatarUri,
} from './profilePhotoStore';

const DEFAULT_PREFERENCES: ProfilePreferencesDto = {
  notificationsEnabled: true,
  locationEnabled: true,
  temperatureUnit: 'CELSIUS',
};

export function ProfileScreen() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { user, logout } = useAuth();
  const storedLocalAvatar = useLocalProfileAvatarUri();

  const [name, setName] = useState(
    user?.clientProfile?.name ?? user?.florist?.name ?? 'Usuário PlantCare'
  );
  const [email, setEmail] = useState(user?.email ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.clientProfile?.avatarUrl ?? null
  );
  const [preferences, setPreferences] = useState<ProfilePreferencesDto>(DEFAULT_PREFERENCES);
  const [followedFlorists, setFollowedFlorists] = useState<FollowedFloristDto[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [isPrivacyModalVisible, setIsPrivacyModalVisible] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const [isPasswordModalVisible, setIsPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const loadProfile = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'refresh') {
      setIsRefreshing(true);
    }
    setLoadError(null);

    try {
      const [details, followedResponse] = await Promise.all([
        getProfileDetails(),
        getFollowedFlorists().catch(() => ({ items: [], isEmpty: true, emptyMessage: null })),
        hydrateLocalProfileAvatarUri(),
      ]);
      setName(details.name);
      setEmail(details.email);
      setAvatarUrl(details.avatarUrl);
      setPreferences(details.preferences);
      setFollowedFlorists(Array.isArray(followedResponse.items) ? followedResponse.items : []);
    } catch (error) {
      setLoadError(
        toApiError(error, 'Não foi possível carregar os dados do perfil.').message
      );
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProfile('initial');
    }, [loadProfile])
  );

  const handleBack = () => {
    router.navigate('/');
  };

  const openEditProfile = () => {
    router.push('/edit-profile');
  };

  const openChangePassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordError(null);
    setIsPasswordModalVisible(true);
  };

  const handleSavePassword = async () => {
    if (isSavingPassword) {
      return;
    }

    if (!currentPassword) {
      setPasswordError('Informe sua senha atual.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordError('A nova senha deve ter pelo menos 8 caracteres, letra e número.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('As senhas não coincidem.');
      return;
    }

    setPasswordError(null);
    setIsSavingPassword(true);
    try {
      await changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setIsPasswordModalVisible(false);
      showToast({ type: 'success', message: 'Senha alterada com sucesso.' });
    } catch (error) {
      setPasswordError(toApiError(error, 'Não foi possível alterar a senha.').message);
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleToggleNotifications = async () => {
    const nextValue = !preferences.notificationsEnabled;
    setPreferences((current) => ({ ...current, notificationsEnabled: nextValue }));

    try {
      const updated = await updateProfilePreferences({ notificationsEnabled: nextValue });
      setPreferences(updated);
      showToast({
        type: 'success',
        message: nextValue ? 'Notificações ativadas.' : 'Notificações desativadas.',
      });
    } catch (error) {
      setPreferences((current) => ({ ...current, notificationsEnabled: !nextValue }));
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível salvar a preferência.').message,
      });
    }
  };

  const handleToggleTemperatureUnit = async () => {
    const nextUnit =
      preferences.temperatureUnit === 'CELSIUS' ? 'FAHRENHEIT' : 'CELSIUS';
    setPreferences((current) => ({ ...current, temperatureUnit: nextUnit }));

    try {
      const updated = await updateProfilePreferences({ temperatureUnit: nextUnit });
      setPreferences(updated);
      showToast({
        type: 'success',
        message: `Unidade alterada para ${nextUnit === 'CELSIUS' ? '°C' : '°F'}.`,
      });
    } catch (error) {
      setPreferences((current) => ({
        ...current,
        temperatureUnit: nextUnit === 'CELSIUS' ? 'FAHRENHEIT' : 'CELSIUS',
      }));
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível alterar a unidade.').message,
      });
    }
  };

  const handleToggleLocation = async () => {
    const nextLocation = !preferences.locationEnabled;
    setPreferences((current) => ({ ...current, locationEnabled: nextLocation }));

    try {
      const updated = await updateProfilePreferences({ locationEnabled: nextLocation });
      setPreferences(updated);
      showToast({
        type: 'success',
        message: nextLocation ? 'Localização ativada.' : 'Localização desativada.',
      });
    } catch (error) {
      setPreferences((current) => ({ ...current, locationEnabled: !nextLocation }));
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível atualizar a localização.').message,
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'info', message: 'Você saiu da sua conta.' });
  };

  const handleRequestDeletion = async () => {
    if (isDeletingAccount) {
      return;
    }

    setIsDeletingAccount(true);
    try {
      await requestAccountDeletion();
      setIsPrivacyModalVisible(false);
      showToast({
        type: 'info',
        message: 'Solicitação de exclusão registrada. Sua sessão foi encerrada.',
        durationMs: 4500,
      });
      await logout();
    } catch (error) {
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível solicitar a exclusão da conta.').message,
        durationMs: 4000,
      });
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(44, insets.top),
            paddingBottom: spacing.lg,
          },
        ]}
        refreshControl={
          <RefreshControl
            colors={[colors.semantic.actionPrimary]}
            onRefresh={() => void loadProfile('refresh')}
            refreshing={isRefreshing}
            tintColor={colors.semantic.actionPrimary}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.innerContainer}>
          <View style={styles.headerRow}>
            <Pressable
              accessibilityLabel="Voltar para a Home"
              accessibilityRole="button"
              hitSlop={8}
              onPress={handleBack}
              style={styles.backButton}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
            </Pressable>
            <Typography accessibilityRole="header" style={styles.title}>
              Meu perfil
            </Typography>
          </View>

          <View style={styles.profileCard}>
            {(storedLocalAvatar !== undefined ? storedLocalAvatar : avatarUrl) ? (
              <Image
                accessibilityLabel={name}
                contentFit="cover"
                contentPosition={{ top: '25%', left: '50%' }}
                source={{ uri: (storedLocalAvatar !== undefined ? storedLocalAvatar : avatarUrl) ?? '' }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{ ios: 'person.fill', android: 'person', web: 'person' }}
                  size={32}
                  tintColor={colors.semantic.actionPrimary}
                />
              </View>
            )}

            <View style={styles.profileInfo}>
              <Typography numberOfLines={1} style={styles.profileName}>
                {name}
              </Typography>
              <Typography numberOfLines={1} style={styles.profileEmail}>
                {email}
              </Typography>
              <Pressable
                accessibilityRole="button"
                onPress={openEditProfile}
                style={styles.editProfileButton}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                  size={15}
                  tintColor={colors.semantic.actionPrimary}
                />
                <Typography style={styles.editProfileText}>Editar perfil</Typography>
              </Pressable>
            </View>
          </View>

          <FeedbackBanner message={loadError} variant="error" />

          <Typography style={styles.sectionTitle}>Floriculturas que sigo</Typography>
          {followedFlorists.length === 0 ? (
            <View style={styles.emptyCard}>
              <Typography style={styles.emptyCardText}>
                As lojas que você seguir aparecem aqui.
              </Typography>
            </View>
          ) : (
            <View style={styles.groupCard}>
              {followedFlorists.map((florist, index) => (
                <View
                  key={florist.id}
                  style={[
                    styles.floristRow,
                    index < followedFlorists.length - 1 && styles.rowDivider,
                  ]}>
                  {florist.coverImageUrl ? (
                    <Image
                      accessibilityLabel={florist.name}
                      contentFit="cover"
                      source={{ uri: florist.coverImageUrl }}
                      style={styles.floristThumb}
                    />
                  ) : (
                    <View style={styles.floristThumbFallback}>
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={{ ios: 'leaf.fill', android: 'eco', web: 'eco' }}
                        size={18}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </View>
                  )}
                  <View style={styles.floristInfo}>
                    <Typography numberOfLines={1} style={styles.floristName}>
                      {florist.name}
                    </Typography>
                    <Typography numberOfLines={1} style={styles.floristLocation}>
                      {florist.location.summary}
                    </Typography>
                  </View>
                </View>
              ))}
            </View>
          )}

          <Typography style={styles.sectionTitle}>Minha conta</Typography>
          <View style={styles.groupCard}>
            <Pressable
              accessibilityRole="button"
              onPress={openEditProfile}
              style={[styles.menuRow, styles.rowDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'person', android: 'person', web: 'person' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Dados pessoais</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={openChangePassword}
              style={[styles.menuRow, styles.rowDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'lock', android: 'lock', web: 'lock' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Alterar senha</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => setIsPrivacyModalVisible(true)}
              style={styles.menuRow}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Privacidade e segurança</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>
          </View>

          <Typography style={styles.sectionTitle}>Preferências</Typography>
          <View style={styles.groupCard}>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: preferences.notificationsEnabled }}
              onPress={() => void handleToggleNotifications()}
              style={[styles.menuRow, styles.rowDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Notificações</Typography>
              <View
                style={[
                  styles.switchTrack,
                  preferences.notificationsEnabled
                    ? styles.switchTrackOn
                    : styles.switchTrackOff,
                ]}>
                <View style={styles.switchThumb} />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => void handleToggleLocation()}
              style={[styles.menuRow, styles.rowDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Localização</Typography>
              <Typography style={styles.menuRowValue}>
                {preferences.locationEnabled ? 'Ativada' : 'Desativada'}
              </Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => void handleToggleTemperatureUnit()}
              style={[styles.menuRow, styles.rowDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'thermometer.medium', android: 'thermostat', web: 'thermostat' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Unidade de temperatura</Typography>
              <Typography style={styles.menuRowValue}>
                {preferences.temperatureUnit === 'CELSIUS' ? '°C' : '°F'}
              </Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>

            <Pressable
              accessibilityLabel="Modo escuro"
              accessibilityRole="switch"
              accessibilityState={{ checked: isDark }}
              onPress={() => void toggleTheme()}
              style={styles.menuRow}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{
                  ios: isDark ? 'moon.fill' : 'sun.max',
                  android: isDark ? 'dark_mode' : 'light_mode',
                  web: isDark ? 'dark_mode' : 'light_mode',
                }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Aparência</Typography>
              <Typography style={styles.menuRowValue}>
                {isDark ? 'Escuro' : 'Claro'}
              </Typography>
              <View
                style={[
                  styles.switchTrack,
                  isDark ? styles.switchTrackOn : styles.switchTrackOff,
                ]}>
                <View style={styles.switchThumb} />
              </View>
            </Pressable>
          </View>

          <Typography style={styles.sectionTitle}>Suporte</Typography>
          <View style={styles.groupCard}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/help-center')}
              style={[styles.menuRow, styles.rowDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'questionmark.circle', android: 'help_outline', web: 'help_outline' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Central de ajuda</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showToast({
                  type: 'info',
                  message: 'PlantCare v1.0.0 — Cuide das suas plantas com facilidade.',
                })
              }
              style={[styles.menuRow, styles.rowDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'info.circle', android: 'info', web: 'info' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Sobre o PlantCare</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showToast({
                  type: 'info',
                  message: 'Seus dados são usados apenas para gerenciar seus cuidados.',
                })
              }
              style={styles.menuRow}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'doc.text', android: 'description', web: 'description' }}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuRowLabel}>Política de privacidade</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => void handleLogout()}
            style={({ pressed }) => [styles.logoutRow, pressed && styles.pressed]}>
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
              size={20}
              tintColor={colors.error[500]}
            />
            <Typography style={styles.logoutText}>Sair da conta</Typography>
          </Pressable>
        </View>
      </ScrollView>

      <HomeBottomNavigation activeTab="profile" bottomInset={insets.bottom} />

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!isDeletingAccount) {
            setIsPrivacyModalVisible(false);
          }
        }}
        transparent
        visible={isPrivacyModalVisible}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Typography style={styles.modalTitle}>Privacidade e segurança</Typography>
            <Typography style={styles.privacyDescription}>
              Seus dados são protegidos por autenticação segura e usados apenas para gerenciar
              suas plantas e lembretes. Caso deseje, você pode solicitar a exclusão da sua conta.
            </Typography>

            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={isDeletingAccount}
                onPress={() => setIsPrivacyModalVisible(false)}
                style={styles.modalCancelButton}>
                <Typography style={styles.modalCancelText}>Fechar</Typography>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isDeletingAccount}
                onPress={() => void handleRequestDeletion()}
                style={styles.modalDangerButton}>
                {isDeletingAccount ? (
                  <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                ) : (
                  <Typography style={styles.modalSaveText}>Excluir conta</Typography>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!isSavingPassword) {
            setIsPasswordModalVisible(false);
          }
        }}
        transparent
        visible={isPasswordModalVisible}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Typography style={styles.modalTitle}>Alterar senha</Typography>

            <View style={styles.modalField}>
              <Typography style={styles.modalLabel}>Senha atual</Typography>
              <TextInput
                accessibilityLabel="Senha atual"
                onChangeText={(value) => {
                  setCurrentPassword(value);
                  setPasswordError(null);
                }}
                placeholder="Digite sua senha atual"
                placeholderTextColor={colors.semantic.textMuted}
                secureTextEntry
                style={styles.modalInput}
                value={currentPassword}
              />
            </View>

            <View style={styles.modalField}>
              <Typography style={styles.modalLabel}>Nova senha</Typography>
              <TextInput
                accessibilityLabel="Nova senha"
                onChangeText={(value) => {
                  setNewPassword(value);
                  setPasswordError(null);
                }}
                placeholder="Mínimo 8 caracteres, letra e número"
                placeholderTextColor={colors.semantic.textMuted}
                secureTextEntry
                style={styles.modalInput}
                value={newPassword}
              />
            </View>

            <View style={styles.modalField}>
              <Typography style={styles.modalLabel}>Confirmar nova senha</Typography>
              <TextInput
                accessibilityLabel="Confirmar nova senha"
                onChangeText={(value) => {
                  setConfirmNewPassword(value);
                  setPasswordError(null);
                }}
                placeholder="Repita a nova senha"
                placeholderTextColor={colors.semantic.textMuted}
                secureTextEntry
                style={styles.modalInput}
                value={confirmNewPassword}
              />
            </View>

            <FeedbackBanner message={passwordError} variant="error" />

            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={isSavingPassword}
                onPress={() => setIsPasswordModalVisible(false)}
                style={styles.modalCancelButton}>
                <Typography style={styles.modalCancelText}>Cancelar</Typography>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isSavingPassword}
                onPress={() => void handleSavePassword()}
                style={styles.modalSaveButton}>
                {isSavingPassword ? (
                  <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                ) : (
                  <Typography style={styles.modalSaveText}>Alterar</Typography>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    marginLeft: -8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginLeft: 6,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: 0,
  },
  profileCard: {
    marginTop: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.green[50],
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.green[100],
  },
  avatarFallback: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.green[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  profileName: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
  },
  profileEmail: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  editProfileButton: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  editProfileText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  sectionTitle: {
    marginTop: 22,
    marginBottom: 10,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
  },
  emptyCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: spacing.md,
  },
  emptyCardText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  floristRow: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  floristThumb: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.green[50],
  },
  floristThumbFallback: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.green[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  floristInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  floristName: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  floristLocation: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  groupCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: spacing.md,
  },
  menuRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  menuRowLabel: {
    flex: 1,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  menuRowValue: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: radius.full,
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'flex-end',
  },
  switchTrackOff: {
    backgroundColor: colors.neutral.gray300,
    alignItems: 'flex-start',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  logoutRow: {
    marginTop: 24,
    marginBottom: 8,
    minHeight: 44,
    paddingHorizontal: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
  },
  logoutText: {
    color: colors.error[500],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.75,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 27, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surface,
    padding: spacing.lg,
    gap: 12,
  },
  modalTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
  },
  modalField: {
    gap: 6,
  },
  modalLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  modalInput: {
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 14,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
  },
  modalActions: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  modalSaveButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  modalDangerButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.error[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyDescription: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
});
