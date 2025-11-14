import { useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSignIn } from '@clerk/clerk-expo';

export default function SignInCallback() {
  const { handleRedirectCallback, isLoaded } = useSignIn();
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    if (!isLoaded) return;

    (async () => {
      try {
        await handleRedirectCallback(params);
        router.replace('/');
      } catch (err) {
        router.replace('/clerk/sign-in');
      }
    })();
  }, [isLoaded]);

  return null;
}
