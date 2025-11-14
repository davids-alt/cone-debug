import { useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSignUp, useSignIn } from '@clerk/clerk-expo';

export default function SignUpCallback() {
  const { handleRedirectCallback, isLoaded } = useSignUp();
  const fallback = useSignIn();
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    if (!isLoaded || !fallback.isLoaded) return;

    (async () => {
      try {
        await handleRedirectCallback(params);
        router.replace('/');
      } catch {
        try {
          await fallback.handleRedirectCallback(params);
          router.replace('/');
        } catch {
          router.replace('/clerk/sign-up');
        }
      }
    })();
  }, [isLoaded, fallback.isLoaded]);

  return null;
}
