import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { Platform, AppState } from "react-native";
import { mockMode } from "../constants/brand";
import { authStorage } from "./authStorage";
import { firebaseAuth, firebaseEnabled } from "./firebase";
import { withTimeout } from "./timeout";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const configured = Boolean(url && key);
export const supabase = configured
  ? createClient(url!, key!, {
      ...(firebaseEnabled
        ? {
            accessToken: async () => {
              await withTimeout(firebaseAuth.authStateReady(), 10_000);
              const user = firebaseAuth.currentUser;
              return user?.emailVerified
                ? withTimeout(user.getIdToken(), 10_000)
                : null;
            },
          }
        : {}),
      auth: {
        storage: authStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === "web",
        flowType: "pkce",
      },
    })
  : null;
if (supabase && !firebaseEnabled && !mockMode && Platform.OS !== "web")
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
export function requireSupabase() {
  if (!supabase)
    throw new Error(
      "Connect your Supabase project in the environment configuration first.",
    );
  return supabase;
}
