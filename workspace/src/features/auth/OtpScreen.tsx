import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { MailCheck } from "@/src/components/icons";
import { z } from "zod";
import { BrandMark } from "../../components/Brand";
import { Button, Card, Input, Label, Screen } from "../../components/ui";
import { requireSupabase } from "../../lib/supabase";
import { setRememberSession } from "../../lib/authStorage";
import { mockMode } from "../../constants/brand";
import { useTheme } from "../../theme";

export default function OtpScreen() {
  const params = useLocalSearchParams<{ email?: string; purpose?: string }>();
  const signup = params.purpose === "signup";
  const [email, setEmail] = useState(params.email || "");
  const [sent, setSent] = useState(signup && Boolean(params.email));
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(signup ? 60 : 0);
  const { colors: c } = useTheme();
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(
      () => setCooldown((n) => Math.max(0, n - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function requestCode() {
    if (busy || cooldown > 0) return;
    const address = email.trim().toLowerCase();
    if (!z.email().safeParse(address).success) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (mockMode)
        throw new Error("Email codes require a connected Supabase project.");
      await setRememberSession(true);
      const db = requireSupabase();
      const result = signup
        ? await db.auth.resend({ type: "signup", email: address })
        : await db.auth.signInWithOtp({
            email: address,
            options: { shouldCreateUser: false },
          });
      if (result.error) throw result.error;
      setEmail(address);
      setCode("");
      setSent(true);
      setCooldown(60);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Couldn’t send the code. Try again shortly.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    if (busy) return;
    if (!/^\d{6,10}$/.test(code.trim())) {
      setError("Enter the complete numeric code from your email.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await setRememberSession(true);
      const { data, error } = await requireSupabase().auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code.trim(),
        type: "email",
      });
      if (error) throw error;
      if (!data.session)
        throw new Error("No session was created. Request a new code.");
      setCode("");
      router.replace(signup ? "/onboarding" : "/");
    } catch {
      setError(
        "That code is invalid or expired. Check the latest email or request a new code.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="">
      <View
        style={{
          maxWidth: 440,
          width: "100%",
          alignSelf: "center",
          gap: 24,
          paddingVertical: 30,
        }}
      >
        <BrandMark size={44} />
        <Label size={28} weight="700">
          {sent ? "Check your email" : "Sign in with a code"}
        </Label>
        <Label muted>
          {sent
            ? `Enter the code sent to ${email}. You can stay in the app.`
            : "Get a one-time sign-in code for your existing account. No password needed."}
        </Label>
        <Card>
          <MailCheck size={30} color={c.primary} />
          {sent ? (
            <Input
              label="Verification code"
              value={code}
              onChangeText={(value) => setCode(value.replace(/\D/g, ""))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={10}
            />
          ) : (
            <Input
              label="Email address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
          )}
          {Boolean(error) && (
            <Label color={c.danger} size={12}>
              {error}
            </Label>
          )}
          <Button
            title={sent ? "Verify and continue" : "Send code"}
            loading={busy}
            onPress={() => void (sent ? verifyCode() : requestCode())}
          />
          {sent && (
            <Button
              title={cooldown ? `Resend code in ${cooldown}s` : "Resend code"}
              variant="secondary"
              disabled={busy || cooldown > 0}
              onPress={() => void requestCode()}
            />
          )}
          {sent && !signup && (
            <Button
              title="Use a different email"
              variant="ghost"
              disabled={busy}
              onPress={() => {
                setSent(false);
                setCode("");
                setError("");
              }}
            />
          )}
          <Button
            title="Back to sign in"
            variant="ghost"
            disabled={busy}
            onPress={() => router.replace("/auth/login")}
          />
        </Card>
        <Label muted size={12}>
          Never share your verification code. Only enter it in InvoiceFlow.
        </Label>
      </View>
    </Screen>
  );
}
