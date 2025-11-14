import { Platform } from 'react-native';
import type { TokenCache } from '@clerk/clerk-expo';

// Lazy imports — prevents web crashes
let SecureStore: typeof import('expo-secure-store') | null = null;
if (Platform.OS !== 'web') {
  SecureStore = require('expo-secure-store');
}

// WEB IMPLEMENTATION — safe and SSR-friendly
async function webGetToken(key: string): Promise<string | null> {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function webSetToken(key: string, value: string | null): Promise<void> {
  try {
    if (typeof window === 'undefined') return;
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore
  }
}

// NATIVE IMPLEMENTATION — uses expo-secure-store
async function nativeGetToken(key: string): Promise<string | null> {
  if (!SecureStore) return null;
  return await SecureStore.getItemAsync(key);
}

async function nativeSetToken(key: string, value: string | null): Promise<void> {
  if (!SecureStore) return;
  if (value === null) {
    await SecureStore.deleteItemAsync(key);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

// HYBRID EXPORT
export const tokenCache: TokenCache = {
  async getToken(key) {
    return Platform.OS === 'web'
      ? webGetToken(key)
      : nativeGetToken(key);
  },
  async saveToken(key, value) {
    return Platform.OS === 'web'
      ? webSetToken(key, value)
      : nativeSetToken(key, value);
  },
};
