import { View, StyleSheet } from 'react-native';
import { SignUp, ClerkLoaded } from '@clerk/clerk-react';

export default function ClerkSignUpWeb() {
  return (
    <View style={styles.container}>
      <ClerkLoaded>
        <SignUp
          routing="path"
          path="/clerk/sign-up"
          signInUrl="/clerk/sign-in"
          afterSignUpUrl="/"
        />
      </ClerkLoaded>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
});
