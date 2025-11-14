import React from "react";
import { View, Text } from "react-native";
import { ClerkProvider } from "@clerk/clerk-expo";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { tokenCache } from "@/utils/cache";
import { AuthProvider } from "@/utils/context";
import { CartProvider } from "@/utils/cart";

const MissingPublishableKey = () => (
  <View
    style={{
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "#fff",
      padding: 24,
    }}
  >
    <Text style={{ fontWeight: "600", fontSize: 16, textAlign: "center" }}>
      Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in .env.local
    </Text>
  </View>
);

export default function RootLayout() {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!publishableKey) {
    return <MissingPublishableKey />;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      frontendApi="dashing-gibbon-53.clerk.accounts.dev"
      tokenCache={tokenCache}
    >
      <AuthProvider>
        <CartProvider>
          <Slot />
          <StatusBar style="auto" />
        </CartProvider>
      </AuthProvider>
    </ClerkProvider>
  );
}
