import { getAuth } from "@firebase/auth";
import { initializeApp } from "@firebase/app";

const env = import.meta.env;
export const firebaseEnabled = env.EXPO_PUBLIC_AUTH_PROVIDER === "firebase";
export const firebaseAuth = firebaseEnabled && env.EXPO_PUBLIC_FIREBASE_API_KEY
  ? getAuth(initializeApp({
      apiKey: env.EXPO_PUBLIC_FIREBASE_API_KEY,
      authDomain: env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      appId: env.EXPO_PUBLIC_FIREBASE_APP_ID,
    }))
  : null;

