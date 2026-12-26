import { GoogleMark } from "../../components/GoogleMark";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { BrandMark } from "../../components/Brand";
import { authErrorMessage } from "../../utils/authError";
import { adminProfile } from "../../services/admin";
import { useState } from "react";
import { View, Pressable, Platform } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import {
  ArrowRight,
  CheckCircle2,
  Square,
  SquareCheck,
} from "@/src/components/icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, Label, Button, Screen, Input, Row } from "../../components/ui";
import { useTheme } from "../../theme";
import { brand, mockMode } from "../../constants/brand";
import { usePreferences } from "../../store/preferences";
import { requireSupabase } from "../../lib/supabase";
import { setRememberSession } from "../../lib/authStorage";
import {
  firebaseAuth,
  firebaseEnabled,
  prepareFirebaseSession,
} from "../../lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  updatePassword,
  updateProfile,
} from "firebase/auth";
const schema = z.object({
  name: z.string(),
  email: z.string(),
  password: z.string(),
  confirm: z.string(),
});
type Form = z.infer<typeof schema>;
export default function AuthScreen() {
  const { mode = "welcome" } = useLocalSearchParams<{ mode: string }>();
  const { colors: c } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [remember, setRemember] = useState(true);
  const { control, handleSubmit } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", confirm: "" },
  });
  const setSession = usePreferences((s) => s.setDemoSession);
  async function enterAccount(verified: boolean) {
    const profile = verified ? await adminProfile().catch(() => null) : null;
    router.replace(
      verified ? (profile?.admin ? "/admin" : "/") : "/auth/verify-email",
    );
  }
  async function continueWithGoogle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {


      await setRememberSession(remember);
      await prepareFirebaseSession(remember);
      const { user } = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
      await enterAccount(user.emailVerified);
    } catch (err) {
      setError(
        (err as { code?: string })?.code ===
          "auth/account-exists-with-different-credential"
          ? "Sign in with your existing email and password to access this account."
          : "Google sign-in could not finish. Try again or use email and password.",
      );
    } finally {
      setBusy(false);
    }
  }
  const submit = async (v: Form) => {
    setError("");
    if (mode === "signup" && v.name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (mode !== "update-password" && !z.email().safeParse(v.email).success) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode !== "reset" && !v.password) {
      setError("Enter your password.");
      return;
    }
    if (["signup", "update-password"].includes(mode) && v.password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (
      ["signup", "update-password"].includes(mode) &&
      (!/[A-Z]/.test(v.password) ||
        !/[0-9]/.test(v.password) ||
        v.password !== v.confirm)
    ) {
      setError(
        "Use an uppercase letter and a number, and make sure passwords match.",
      );
      return;
    }
    setBusy(true);
    try {
      if (mockMode) {
        if (mode === "reset") {
          setDone(true);
          return;
        }
        setSession(true);
        router.replace(mode === "signup" ? "/onboarding" : "/");
        return;
      }
      await setRememberSession(remember);
      if (firebaseEnabled) {
        await prepareFirebaseSession(remember);
        const email = v.email.trim().toLowerCase();
        if (mode === "signup") {
          const { user } = await createUserWithEmailAndPassword(
            firebaseAuth,
            email,
            v.password,
          );
          await updateProfile(user, { displayName: v.name.trim() });
          router.replace("/auth/verify-email");
          await sendEmailVerification(user);
        } else if (mode === "reset") {
          await sendPasswordResetEmail(firebaseAuth, email);
          setDone(true);
        } else if (mode === "update-password") {
          if (!firebaseAuth.currentUser)
            throw new Error("Please sign in again.");
          await updatePassword(firebaseAuth.currentUser, v.password);
          router.replace("/");
        } else {
          const { user } = await signInWithEmailAndPassword(
            firebaseAuth,
            email,
            v.password,
          );
          await enterAccount(user.emailVerified);
        }
        return;
      }
      const db = requireSupabase();
      if (mode === "signup") {
        const result = await db.auth.signUp({
          email: v.email,
          password: v.password,
          options: {
            data: { full_name: v.name },
            emailRedirectTo: Linking.createURL("/auth/login"),
          },
        });
        if (result.error) throw result.error;
        if (result.data.session) router.replace("/onboarding");
        else setDone(true);
      } else if (mode === "reset") {
        const result = await db.auth.resetPasswordForEmail(v.email, {
          redirectTo: Linking.createURL("/auth/update-password"),
        });
        if (result.error) throw result.error;
        setDone(true);
      } else if (mode === "update-password") {
        const result = await db.auth.updateUser({ password: v.password });
        if (result.error) throw result.error;
        router.replace("/");
      } else {
        const result = await db.auth.signInWithPassword({
          email: v.email,
          password: v.password,
        });
        if (result.error) throw result.error;
        router.replace("/");
      }
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const titles: Record<string, string> = {
    welcome: "Good work deserves\nto get paid.",
    login: "Welcome back",
    signup: "Start your next chapter",
    reset: "Reset your password",
    "update-password": "Choose a new password",
  };
  const field = (name: keyof Form, label: string, secure = false) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Input
          label={label}
          value={field.value}
          onChangeText={field.onChange}
          secureTextEntry={secure}
          autoCapitalize={name === "email" ? "none" : "sentences"}
          keyboardType={name === "email" ? "email-address" : "default"}
        />
      )}
    />
  );
  return (
    <Screen title="">
      <View
        style={{
          maxWidth: 440,
          width: "100%",
          alignSelf: "center",
          gap: 28,
          paddingVertical: 30,
        }}
      >
        <Row>
          <BrandMark size={44} />
          <Label size={23} weight="700">
            {brand.name}
          </Label>
        </Row>
        <View style={{ gap: 12 }}>
          <Label size={mode === "welcome" ? 42 : 28} weight="700">
            {titles[mode] || titles.login}
          </Label>
          <Label muted>
            {mode === "welcome"
              ? "Invoices, clients and cash flow. One beautifully organized workspace."
              : mode === "reset"
                ? "We’ll email you a secure link to reset your password."
                : "Bring clarity to your business finances."}
          </Label>
        </View>
        {mode === "welcome" ? (
          <>
            <Card>
              {[
                "Create invoices that mean business",
                "Stay ahead of overdue payments",
                "Know exactly where you stand",
              ].map((s) => (
                <Row key={s}>
                  <CheckCircle2 size={18} color={c.primary} />
                  <Label size={13}>{s}</Label>
                </Row>
              ))}
            </Card>
            <Button
              title="Create an account"
              icon={ArrowRight}
              onPress={() => router.push("/auth/signup")}
            />
            <Button
              title="Sign in"
              variant="secondary"
              onPress={() => router.push("/auth/login")}
            />
            {mockMode && (
              <Button
                title="Explore demo workspace"
                variant="ghost"
                onPress={() => {
                  setSession(true);
                  router.replace("/");
                }}
              />
            )}
          </>
        ) : done ? (
          <Card>
            <CheckCircle2 color={c.success} size={30} />
            <Label size={20} weight="600">
              Check your inbox
            </Label>
            <Label muted>
              {mockMode
                ? "Demo mode: no email was sent. Configure Supabase to enable real authentication."
                : mode === "signup"
                  ? "Open the confirmation link in your email, then return to InvoiceFlow and sign in with your email and password."
                  : "If the address is eligible, you’ll receive an email with the next steps."}
            </Label>
            <Button
              title="Back to sign in"
              onPress={() => {
                setDone(false);
                router.replace("/auth/login");
              }}
            />
          </Card>
        ) : (
          <Card>
            {mode === "signup" && field("name", "Full name")}
            {mode !== "update-password" && field("email", "Email address")}
            {mode !== "reset" && field("password", "Password", true)}
            {["signup", "update-password"].includes(mode) &&
              field("confirm", "Confirm password", true)}
            {mode === "login" && (
              <Row style={{ justifyContent: "space-between" }}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: remember }}
                  onPress={() => setRemember(!remember)}
                >
                  <Row style={{ gap: 6 }}>
                    {remember ? (
                      <SquareCheck size={17} color={c.primary} />
                    ) : (
                      <Square size={17} color={c.secondary} />
                    )}
                    <Label size={11}>Remember session</Label>
                  </Row>
                </Pressable>
                <Pressable onPress={() => router.push("/auth/reset")}>
                  <Label size={11} color={c.primary}>
                    Forgot password?
                  </Label>
                </Pressable>
              </Row>
            )}
            {Boolean(error) && (
              <Label color={c.danger} size={12}>
                {error}
              </Label>
            )}
            <Button
              title={
                mode === "signup"
                  ? "Create account"
                  : mode === "reset"
                    ? "Send reset link"
                    : mode === "update-password"
                      ? "Update password"
                      : "Sign in"
              }
              loading={busy}
              onPress={() => void handleSubmit(submit)()}
            />
            {Platform.OS === "web" &&
              !mockMode &&
              firebaseEnabled &&
              ["login", "signup"].includes(mode) && (
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={continueWithGoogle}
                  style={{
                    minHeight: 48,
                    borderWidth: 1,
                    borderColor: c.border,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: busy ? 0.5 : 1,
                  }}
                >
                  <Row>
                    <GoogleMark />
                    <Label weight="600">Continue with Google</Label>
                  </Row>
                </Pressable>
              )}
            {mode === "signup" && (
              <>
                <Label muted size={11}>
                  By creating an account, you agree to the Terms & conditions.
                  The app trial does not authorize an automatic charge.
                </Label>
                <Button
                  title="Read terms & conditions"
                  variant="ghost"
                  onPress={() => router.push("/terms")}
                />
                <Button
                  title="Read privacy policy"
                  variant="ghost"
                  onPress={() => router.push("/privacy")}
                />
              </>
            )}
            <Button
              title="Back"
              variant="ghost"
              onPress={() => router.replace("/auth/welcome")}
            />
            {mockMode && (
              <Label muted size={11}>
                Demo mode — credentials are validated locally and never stored.
                No account or email is created.
              </Label>
            )}
          </Card>
        )}
      </View>
    </Screen>
  );
}

