import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { makeRedirectUri } from 'expo-auth-session';
import { useOAuth } from '@clerk/clerk-expo';

import { useWarmUpBrowser } from '@/hooks/useWarmUpBrowser';

const SSO_CALLBACK_PATH = '/clerk/sign-in/sso-callback';

export default function ClerkSignInScreen() {
  useWarmUpBrowser();
  const router = useRouter();
  const apple = useOAuth({ strategy: 'oauth_apple' });
  const google = useOAuth({ strategy: 'oauth_google' });
  const isWeb = Platform.OS === 'web';

  const redirectUrl = useMemo(() => {
    if (Platform.OS === 'web') return undefined;

    return makeRedirectUri({
      scheme: 'myapp',
      path: SSO_CALLBACK_PATH,
      preferLocalhost: true, // Expo Go uses exp+myapp://
    });
  }, []);

  // DEBUG: detect OAuth loading state
  console.log('🔍 [DEBUG] Google isLoaded =', google.isLoaded);
  console.log('🔍 [DEBUG] Apple isLoaded =', apple.isLoaded);

  // -----------------------------------------------------
  // GOOGLE LOGIN
  // -----------------------------------------------------
  const onGoogleSignIn = useCallback(async () => {
    if (!google.isLoaded) {
      console.log('❌ [DEBUG] Google OAuth NOT loaded');
      return;
    }

    try {
      console.log('➡️ [DEBUG] Starting Google OAuth with redirect =', redirectUrl);

      const { createdSessionId, setActive, signIn, signUp } =
        await google.startOAuthFlow({ redirectUrl });

      console.log('🔍 [DEBUG] Google OAuth response:', {
        createdSessionId,
        hasSetActive: !!setActive,
        hasSignIn: !!signIn,
        hasSignUp: !!signUp,
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace('/');
        return;
      }

      if (signIn) await signIn.reload();
      if (signUp) await signUp.reload();
    } catch (err) {
      console.error('❌ Google OAuth error:', err);
    }
  }, [google, redirectUrl, router]);

  // -----------------------------------------------------
  // APPLE LOGIN
  // -----------------------------------------------------
  const onAppleSignIn = useCallback(async () => {
    if (!apple.isLoaded) {
      console.log('❌ [DEBUG] Apple OAuth NOT loaded');
      return;
    }

    try {
      console.log('➡️ [DEBUG] Starting Apple OAuth with redirect =', redirectUrl);

      const { createdSessionId, setActive, signIn, signUp } =
        await apple.startOAuthFlow({ redirectUrl });

      console.log('🔍 [DEBUG] Apple OAuth response:', {
        createdSessionId,
        hasSetActive: !!setActive,
        hasSignIn: !!signIn,
        hasSignUp: !!signUp,
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace('/');
        return;
      }

      if (signIn) await signIn.reload();
      if (signUp) await signUp.reload();
    } catch (err) {
      console.error('❌ Apple OAuth error:', err);
    }
  }, [apple, redirectUrl, router]);

  // -----------------------------------------------------
  // WEB (Hosted Clerk UI)
  // -----------------------------------------------------
  if (isWeb) {
    const { SignIn: WebSignIn } = require('@clerk/clerk-react');

    return (
      <View style={styles.webContainer}>
        <WebSignIn
          routing="path"
          path="/clerk/sign-in"
          signUpUrl="/clerk/sign-up"
          afterSignInUrl="/"
        />
      </View>
    );
  }

  // -----------------------------------------------------
  // NATIVE (Button-based OAuth)
  // -----------------------------------------------------
  return (
    <View style={styles.nativeContainer}>
      <Text style={styles.title}>Bem-vindo de volta</Text>
      <Text style={styles.subtitle}>Entre para continuar.</Text>

      {/* GOOGLE BUTTON */}
      <TouchableOpacity
        style={[styles.button, !google.isLoaded && styles.buttonDisabled]}
        onPress={onGoogleSignIn}
        disabled={!google.isLoaded}
      >
        {google.isLoaded ? (
          <Text style={styles.buttonText}>Continuar com Google</Text>
        ) : (
          <ActivityIndicator color="#fff" />
        )}
      </TouchableOpacity>

      {/* APPLE BUTTON */}
      <TouchableOpacity
        style={[styles.button, !apple.isLoaded && styles.buttonDisabled]}
        onPress={onAppleSignIn}
        disabled={!apple.isLoaded}
      >
        {apple.isLoaded ? (
          <Text style={styles.buttonText}>Continuar com Apple</Text>
        ) : (
          <ActivityIndicator color="#fff" />
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/clerk/sign-up')}>
        <Text style={styles.linkText}>Criar conta</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  nativeContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#6b7280', marginBottom: 24 },
  button: {
    backgroundColor: '#000',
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
