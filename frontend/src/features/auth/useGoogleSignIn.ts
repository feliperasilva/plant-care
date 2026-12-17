export interface UseGoogleSignInOptions {
  onSuccessToken: (idToken: string) => Promise<void>;
  onError: (message: string) => void;
}

export interface UseGoogleSignInResult {
  isConfigured: boolean;
  isLoading: boolean;
  signIn: () => Promise<void>;
}

/**
 * Temporarily disabled stub so the app builds cleanly without
 * `@react-native-google-signin/google-signin` installed.
 */
export function useGoogleSignIn(options: UseGoogleSignInOptions): UseGoogleSignInResult {
  void options;

  return {
    isConfigured: false,
    isLoading: false,
    signIn: async () => undefined,
  };
}

/*
 * Preserved native Google Sign-In implementation for future activation:
 *
import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { useCallback, useEffect, useState } from 'react';

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '';

export function useGoogleSignIn({
  onSuccessToken,
  onError,
}: UseGoogleSignInOptions): UseGoogleSignInResult {
  const [isLoading, setIsLoading] = useState(false);
  const isConfigured = GOOGLE_WEB_CLIENT_ID.length > 0;

  useEffect(() => {
    if (!isConfigured) {
      return;
    }

    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
    });
  }, [isConfigured]);

  const signIn = useCallback(async () => {
    if (!isConfigured) {
      onError('O login com Google não está configurado neste ambiente.');
      return;
    }
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();

      if (isCancelledResponse(response)) {
        return;
      }

      if (!isSuccessResponse(response) || !response.data.idToken) {
        onError('Não foi possível obter o token de autenticação do Google.');
        return;
      }

      await onSuccessToken(response.data.idToken);
    } catch (error) {
      if (isErrorWithCode(error)) {
        if (error.code === statusCodes.SIGN_IN_CANCELLED) {
          return;
        }
        if (error.code === statusCodes.IN_PROGRESS) {
          return;
        }
        if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          onError('Google Play Services não está disponível ou precisa ser atualizado.');
          return;
        }
      }

      onError('Não foi possível entrar com o Google. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, isLoading, onError, onSuccessToken]);

  return {
    isConfigured,
    isLoading,
    signIn,
  };
}
*/
