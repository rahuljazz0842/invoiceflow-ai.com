import { getApp, getApps, initializeApp } from "firebase/app";
import * as Auth from "firebase/auth";
import type { Persistence } from "firebase/auth";
import { Platform } from "react-native";
import { authStorage } from "./authStorage";

export const firebaseEnabled =
  process.env.EXPO_PUBLIC_AUTH_PROVIDER === "firebase";
const app = getApps().length
  ? getApp()
  : initializeApp({
      apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "demo-invoiceflow",
      authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    });
// Metro selects Firebase's React Native entry point; its web types omit this API.
const nativeAuth = Auth as typeof Auth & {
  getReactNativePersistence(storage: typeof authStorage): Persistence;
};
// Firebase storage keys include colons, which SecureStore does not accept.
const storageKey = (key: string) =>
  "firebase." +
  Array.from(key, (character) =>
    character.charCodeAt(0).toString(16).padStart(4, "0"),
  ).join("");
const firebaseStorage = {
  getItem: (key: string) => authStorage.getItem(storageKey(key)),
  setItem: (key: string, value: string) =>
    authStorage.setItem(storageKey(key), value),
  removeItem: (key: string) => authStorage.removeItem(storageKey(key)),
};
export const firebaseAuth = (() => {
  try {
    return Auth.initializeAuth(app, {
      persistence:
        Platform.OS === "web"
          ? Auth.browserLocalPersistence
          : nativeAuth.getReactNativePersistence(firebaseStorage),
    });
  } catch (e) {
    if ((e as { code?: string }).code === "auth/already-initialized")
      return Auth.getAuth(app);
    throw e;
  }
})();
export async function prepareFirebaseSession(remember: boolean) {
  if (Platform.OS === "web")
    await Auth.setPersistence(
      firebaseAuth,
      remember ? Auth.browserLocalPersistence : Auth.inMemoryPersistence,
    );
}
