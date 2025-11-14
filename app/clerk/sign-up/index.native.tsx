import { useCallback, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { makeRedirectUri } from 'expo-auth-session';
import { useOAuth } from '@clerk/clerk-expo';

import { useWarmUpBrowser } from '@/hooks/useWarmUpBrowser';

// IMPORTANT — correct callback path for SIGN-UP
const SSO_CALLBACK_PATH = '/clerk/sign-up/sso-callback';

export default function ClerkSignUpNative() {
  useWarmUpBrowser();
  const router = useRouter();

  // Using Google OAuth for sign-up
  const { startOAuthFlow, isLoaded } = useOAuth({ strategy: 'oauth_google' });

  const redirectUrl = useMemo(
    () =>
      makeRedirectUri({
        scheme: 'myapp',
        path: SSO_CALLBACK_PATH,
        preferLocalhost: true,
      }),
    []
  );

  const onGoogleSignUp = useCallback(async () => {
    if (!isLoaded) return;

    try {
      const { createdSessionId, setActive, signIn, signUp } =
        await startOAuthFlow({ redirectUrl });

      // If session already created → go home
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace('/');
        return;
      }

      if (signIn) await signIn.reload();
      if (signUp) await signUp.reload();
    } catch (error) {
      console.error('Google OAuth error:', error);
    }
  }, [isLoaded, redirectUrl, startOAuthFlow, router]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Criar conta</Text>
      <Text style={styles.subtitle}>Use sua conta Google para continuar.</Text>

      <TouchableOpacity
        style={[styles.button, !isLoaded && styles.buttonDisabled]}
        onPress={onGoogleSignUp}
        disabled={!isLoaded}
        activeOpacity={0.85}
      >
        {isLoaded ? (
          <Text style={styles.buttonText}>Continuar com Google</Text>
        ) : (
          <ActivityIndicator color="#fff" />
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/clerk/sign-in')}>
        <Text style={styles.linkText}>Já tem conta? Entrar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  title: { fontSize: 26, fontWeight: '700', color: '#111827', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#6b7280', marginBottom: 24 },
  button: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  linkText: {
    textAlign: 'center',
    color: '#2563eb',
    fontWeight: '600',
  },
});
