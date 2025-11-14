import { View } from "react-native";
import { SignUp } from "@clerk/clerk-react";

export default function CatchAllSignUp() {
  return (
    <View style={{ padding: 20 }}>
      <SignUp
        routing="path"
        path="/clerk/sign-up"
        signInUrl="/clerk/sign-in"
        afterSignUpUrl="/"
      />
    </View>
  );
}
