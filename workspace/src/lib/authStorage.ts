import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const volatile = new Map<string, string>();
const rememberKey = "invoiceflow-remember-session";
const persistent =
  Platform.OS === "web"
    ? AsyncStorage
    : {
        getItem: (key: string) => SecureStore.getItemAsync(key),
        setItem: (key: string, value: string) =>
          SecureStore.setItemAsync(key, value),
        removeItem: (key: string) => SecureStore.deleteItemAsync(key),
      };
export async function setRememberSession(remember: boolean) {
  await AsyncStorage.setItem(rememberKey, String(remember));
}
export const authStorage = {
  async getItem(key: string) {
    if ((await AsyncStorage.getItem(rememberKey)) === "false")
      return volatile.get(key) ?? null;
    return persistent.getItem(key);
  },
  async setItem(key: string, value: string) {
    if ((await AsyncStorage.getItem(rememberKey)) === "false") {
      volatile.set(key, value);
      await persistent.removeItem(key);
    } else await persistent.setItem(key, value);
  },
  async removeItem(key: string) {
    volatile.delete(key);
    await persistent.removeItem(key);
  },
};
