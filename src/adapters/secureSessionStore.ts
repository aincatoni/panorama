import * as SecureStore from 'expo-secure-store';
import type { SecureStorePort } from '../ports/secureStore';

export const secureSessionStore: SecureStorePort = {
  getItem(key: string): Promise<string | null> {
    return SecureStore.getItemAsync(key);
  },

  setItem(key: string, value: string): Promise<void> {
    return SecureStore.setItemAsync(key, value);
  },

  deleteItem(key: string): Promise<void> {
    return SecureStore.deleteItemAsync(key);
  },
};

export const supabaseSecureStorage = {
  getItem(key: string): Promise<string | null> {
    return secureSessionStore.getItem(key);
  },
  setItem(key: string, value: string): Promise<void> {
    return secureSessionStore.setItem(key, value);
  },
  removeItem(key: string): Promise<void> {
    return secureSessionStore.deleteItem(key);
  },
};
