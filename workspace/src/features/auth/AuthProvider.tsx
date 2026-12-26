import { useEffect, useState, type ReactNode } from "react";
import { router, useSegments } from "expo-router";
import * as Linking from "expo-linking";
import { mockMode } from "../../constants/brand";
import { supabase } from "../../lib/supabase";
import { usePreferences } from "../../store/preferences";
import { useMembershipAppearance } from "../../store/membershipAppearance";
import { queryClient } from "../../lib/query";
import { onIdTokenChanged } from "firebase/auth";
import { firebaseAuth, firebaseEnabled } from "../../lib/firebase";
import { Screen, Skeleton } from "../../components/ui";
export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(mockMode || !supabase);
  const [authenticated, setAuthenticated] = useState(false);
  const demo = usePreferences((s) => s.demoSession);
  const segments = useSegments();
  useEffect(() => {
    if (mockMode) return;
    if (firebaseEnabled) {
      let previousAccount: string | undefined;
      return onIdTokenChanged(firebaseAuth, (user) => {
        const account = user
          ? `${user.uid}:${user.emailVerified}`
          : "signed-out";
        // Token refreshes must not destroy active workspace queries.
        if (previousAccount !== account) {
          queryClient.clear();
          useMembershipAppearance.getState().set(null, false);
        }
        previousAccount = account;
        setAuthenticated(Boolean(user?.emailVerified));
        setReady(true);
      });
    }
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setAuthenticated(Boolean(data.session));
      setReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setAuthenticated(Boolean(session));
      setReady(true);
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        useMembershipAppearance.getState().set(null, false);
      }
      if (event === "SIGNED_IN")
        void queryClient.invalidateQueries({ queryKey: ["business-data"] });
      if (event === "PASSWORD_RECOVERY")
        router.replace("/auth/update-password");
    });
    const handleURL = async (url: string) => {
      const parsed = Linking.parse(url);
      const code = parsed.queryParams?.code;
      if (typeof code === "string")
        await supabase!.auth.exchangeCodeForSession(code);
    };
    void Linking.getInitialURL().then((url) => {
      if (url) void handleURL(url);
    });
    const listener = Linking.addEventListener(
      "url",
      ({ url }) => void handleURL(url),
    );
    return () => {
      subscription.unsubscribe();
      listener.remove();
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const auth = segments[0] === "auth";
    const publicPage = ["terms", "help", "privacy", "delete-account"].includes(
      segments[0] || "",
    );
    if (!(mockMode ? demo : authenticated) && !auth && !publicPage)
      router.replace("/auth/welcome");
  }, [ready, authenticated, demo, segments]);
  // Do not start workspace queries before the initial auth callback clears stale data.
  if (!ready)
    return (
      <Screen title="Connecting your account">
        <Skeleton />
      </Screen>
    );
  return children;
}
