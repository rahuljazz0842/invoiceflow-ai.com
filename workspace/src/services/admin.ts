import { firebaseAuth } from "../lib/firebase";
import { requireSupabase } from "../lib/supabase";
import { withTimeout } from "../lib/timeout";
export type AdminProfile = {
  firebase_uid: string;
  role: "super" | "admin";
  enabled: boolean;
  permissions: string[];
};
export type AdminUser = {
  uid: string;
  email: string;
  name: string;
  verified: boolean;
  disabled: boolean;
  admin: AdminProfile | null;
  subscription?: {
    trial_ends_at: string;
    paid_until: string | null;
    paid_environment: string | null;
  };
  override?: { blocked: boolean; granted_until: string | null; reason: string };
};
export const permissionLabels: Record<string, string> = {
  "users.read": "View users and dashboard",
  "users.create": "Create user accounts",
  "users.manage": "Enable and disable users",
  "subscriptions.manage": "Grant and revoke access",
  "notifications.send": "Send in-app announcements",
  "audit.read": "View audit history",
};
export const allowed = (
  admin: AdminProfile | null | undefined,
  permission: string,
) =>
  Boolean(
    admin?.enabled &&
    (admin.role === "super" || admin.permissions.includes(permission)),
  );
export async function adminRequest<T = Record<string, unknown>>(
  body: Record<string, unknown>,
): Promise<T> {
  const user = firebaseAuth.currentUser;
  if (!user?.emailVerified)
    throw Error("Please sign in with your verified email.");
  let token = await user.getIdTokenResult();
  if (token.claims.role !== "authenticated") {
    const r = await requireSupabase().functions.invoke("provision-account", {
      headers: { Authorization: `Bearer ${token.token}` },
    });
    if (r.error) throw Error("Account setup could not complete. Please retry.");
    token = await user.getIdTokenResult(true);
  }
  const { data, error } = await withTimeout(
    requireSupabase().functions.invoke("admin-api", {
      body,
      headers: { Authorization: `Bearer ${token.token}` },
    }),
    60000,
  );
  let message = data?.error;
  let code = data?.code;
  if (error && !message && error.context instanceof Response) {
    const details = await error.context.json().catch(() => null);
    message = details?.error;
    code = details?.code;
  }
  if (error || message)
    throw Object.assign(
      Error(
        typeof message === "string"
          ? message
          : "The request could not complete. Please refresh and try again.",
      ),
      { code },
    );
  return data as T;
}
export const adminProfile = () =>
  adminRequest<{ admin: AdminProfile | null }>({ action: "self" });
