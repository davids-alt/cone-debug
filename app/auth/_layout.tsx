import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTitle: 'Entre',
        headerShadowVisible: false,
        animation: 'fade',
        headerBackTitleVisible: false,
      }}
    />
  );
}
