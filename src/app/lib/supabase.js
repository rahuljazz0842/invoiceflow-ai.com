import { monitoredFetch } from "./monitoredFetch";
import { createClient } from "@supabase/supabase-js";
import { firebaseAuth } from "./firebase";

const env = import.meta.env;
const url = env.EXPO_PUBLIC_SUPABASE_URL;
const key = env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && key && firebaseAuth ? createClient(url, key, {
  global: { fetch: monitoredFetch("Website", reportIncident) },
  accessToken: async () => {
    await firebaseAuth.authStateReady();
    const user = firebaseAuth.currentUser;
    return user?.emailVerified ? user.getIdToken() : null;
  },
}) : null;

export function requireSupabase() {
  if (!supabase) throw new Error("Set up the InvoiceFlow backend configuration first.");
  return supabase;
}

async function reportIncident(source, service, kind, status) {
  try {
    if (firebaseAuth?.currentUser?.emailVerified) {
      const details = { source_name: source, service_name: service, error_kind: kind };
      const { error } = await supabase.rpc("report_incident", { ...details, page_name: location.pathname.split("/")[1] === "app" ? location.pathname.split("/")[2] || "dashboard" : "public", http_status: status || null });
      if (error?.code === "PGRST202") await supabase.rpc("report_incident", details);
    }
  } catch { /* Reporting must never interrupt the workspace. */ }
}
const runtimeError = () => { void reportIncident("Website", "runtime", "Unhandled error"); };
window.addEventListener("error", runtimeError);
window.addEventListener("unhandledrejection", runtimeError);
if (import.meta.hot) import.meta.hot.dispose(() => {
  window.removeEventListener("error", runtimeError);
  window.removeEventListener("unhandledrejection", runtimeError);
});