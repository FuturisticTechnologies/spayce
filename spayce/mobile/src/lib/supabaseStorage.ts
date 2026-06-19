import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

/**
 * Supabase auth storage. SecureStore has no real web implementation (native
 * module methods are missing), so we use localStorage on web.
 */
const webAuthStorage = {
  getItem(key: string): Promise<string | null> {
    try {
      if (typeof localStorage === "undefined") return Promise.resolve(null);
      return Promise.resolve(localStorage.getItem(key));
    } catch {
      return Promise.resolve(null);
    }
  },
  setItem(key: string, value: string): Promise<void> {
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
    } catch {
      /* quota / private mode */
    }
    return Promise.resolve();
  },
  removeItem(key: string): Promise<void> {
    try {
      if (typeof localStorage !== "undefined") localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    return Promise.resolve();
  },
};

const nativeAuthStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabaseStorage = Platform.OS === "web" ? webAuthStorage : nativeAuthStorage;
