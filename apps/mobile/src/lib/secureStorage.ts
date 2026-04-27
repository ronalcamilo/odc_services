import * as SecureStore from "expo-secure-store";
import type { StateStorage } from "zustand/middleware";

export const secureStorage: StateStorage = {
  async getItem(name) {
    return SecureStore.getItemAsync(name);
  },
  async setItem(name, value) {
    await SecureStore.setItemAsync(name, value);
  },
  async removeItem(name) {
    await SecureStore.deleteItemAsync(name);
  },
};
