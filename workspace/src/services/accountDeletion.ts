import { confirmIdentity } from "../lib/googleLogin";
import { signOut } from "firebase/auth";
import { firebaseAuth } from "../lib/firebase";
import { queryClient } from "../lib/query";
export async function confirmDeletionSession(password: string) {
  const user = firebaseAuth.currentUser;
  if (!user?.email)
    throw new Error("Sign in again before deleting your account.");
  await confirmIdentity(user, password).catch(() => {
    throw new Error("Could not confirm your identity. Please try again.");
  });
  return user.getIdToken(true);
}
export async function deleteAccount(token: string) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key =
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw new Error("Account deletion is unavailable. Contact support.");
  // Retain the short-lived token in memory for retries if Firebase deletion
  // succeeded but the response was lost; never store it in logs or local files.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  let response: Response;
  try {
    response = await fetch(`${url}/functions/v1/delete-account`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ confirmation: "DELETE" }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok)
    throw new Error(
      "Deletion could not finish yet. Retry on this screen or contact support. Your request may already be processing.",
    );
  const result = await response.json();
  if (result.success !== true)
    throw new Error("Deletion could not be confirmed. Please retry.");
  await signOut(firebaseAuth);
  queryClient.clear();
}
