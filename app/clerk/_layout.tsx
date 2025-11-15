import { Stack } from "expo-router";

export default function ClerkLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTitleAlign: "center",
        headerShadowVisible: false,
        animation: "fade",
        headerBackTitleVisible: false,
      }}
    >
      {/* SIGN IN */}
      <Stack.Screen name="sign-in/index" options={{ title: "Entrar" }} />
      <Stack.Screen name="sign-in/sso-callback" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in/verify-email-address/index" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in/[[...clerk]]/index" options={{ headerShown: false }} />

      {/* SIGN UP */}
      <Stack.Screen name="sign-up/index" options={{ title: "Criar conta" }} />
      <Stack.Screen name="sign-up/sso-callback" options={{ headerShown: false }} />
      <Stack.Screen name="sign-up/verify-email-address/index" options={{ headerShown: false }} />
      <Stack.Screen name="sign-up/[[...clerk]]/index" options={{ headerShown: false }} />
    </Stack>
  );
}
