import { View } from 'react-native';
import { SignUp } from '@clerk/clerk-react';

export default function VerifyEmailSignUp() {
  return (
    <View style={{ padding: 20 }}>
      <SignUp
        routing="path"
        signInUrl="/clerk/sign-in"
        afterSignUpUrl="/"
      />
    </View>
  );
}
