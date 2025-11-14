import { View } from 'react-native';
import { SignIn } from '@clerk/clerk-react';

export default function VerifyEmailSignIn() {
  return (
    <View style={{ padding: 20 }}>
      <SignIn
        routing="path"
        signUpUrl="/clerk/sign-up"
        afterSignInUrl="/"
      />
    </View>
  );
}
