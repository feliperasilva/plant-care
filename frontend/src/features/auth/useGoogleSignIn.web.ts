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
 * Temporarily disabled stub so the web app builds cleanly without
 * `expo-auth-session` installed.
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
 * Preserved web Google Sign-In implementation for future activation:
 *
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '';

export function useGoogleSignIn({
  onSuccessToken,
  onError,
}: UseGoogleSignInOptions): UseGoogleSignInResult {
  const [isExchanging, setIsExchanging] = useState(false);
  const isConfigured = GOOGLE_WEB_CLIENT_ID.length > 0;

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID || 'unconfigured',
  });

  useEffect(() => {
    if (!response) {
      return;
    }

    if (response.type === 'error') {
      onError('Não foi possível concluir a autenticação com o Google.');
      return;
    }

    if (response.type !== 'success') {
      return;
    }

    const idToken =
      response.params?.id_token ?? response.authentication?.idToken ?? null;
    if (!idToken) {
      onError('Não foi possível obter o token de autenticação do Google.');
      return;
    }

    let cancelled = false;

    async function exchangeToken(token: string) {
      try {
        await onSuccessToken(token);
      } catch {
        if (!cancelled) {
          onError('Não foi possível entrar com o Google. Tente novamente.');
        }
      } finally {
        if (!cancelled) {
          setIsExchanging(false);
        }
      }
    }

    void exchangeToken(idToken);

    return () => {
      cancelled = true;
    };
  }, [onError, onSuccessToken, response]);

  const signIn = useCallback(async () => {
    if (!isConfigured || !request) {
      onError('O login com Google não está configurado neste ambiente.');
      return;
    }
    if (isExchanging) {
      return;
    }

    setIsExchanging(true);
    try {
      const result = await promptAsync();
      if (result.type !== 'success') {
        setIsExchanging(false);
      }
    } catch {
      setIsExchanging(false);
      onError('Não foi possível iniciar o login com o Google.');
    }
  }, [isConfigured, isExchanging, onError, promptAsync, request]);

  return {
    isConfigured,
    isLoading: isExchanging,
    signIn,
  };
}
*/
