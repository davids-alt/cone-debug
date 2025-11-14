import { View } from "react-native";
import { SignIn } from "@clerk/clerk-react";

export default function CatchAllSignIn() {
  return (
    <View style={{ padding: 20 }}>
      <SignIn
        routing="path"
        path="/clerk/sign-in"
        signUpUrl="/clerk/sign-up"
        afterSignInUrl="/"
      />
    </View>
  );
}
