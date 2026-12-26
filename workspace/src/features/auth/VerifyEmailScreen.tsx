import { useEffect, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { sendEmailVerification, reload, signOut } from "firebase/auth";
import { firebaseAuth } from "../../lib/firebase";
import { adminProfile } from "../../services/admin";
import { BrandMark } from "../../components/Brand";
import { Button, Card, Label, Screen } from "../../components/ui";

export default function VerifyEmailScreen() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(60);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  async function check() {
    if (busy) return;
    setBusy(true);
    try {
      const user = firebaseAuth.currentUser;
      if (!user) {
        router.replace("/auth/login");
        return;
      }
      await reload(user);
      if (!user.emailVerified) {
        setMessage(
          "Not confirmed yet. Open the latest verification email and click its link, then try again.",
        );
        return;
      }
      await user.getIdToken(true);
      const profile = await adminProfile().catch(() => null);
      router.replace(profile?.admin ? "/admin" : "/");
    } catch {
      setMessage(
        "Couldn’t check verification. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    if (busy || cooldown) return;
    setBusy(true);
    try {
      const user = firebaseAuth.currentUser;
      if (!user) {
        router.replace("/auth/login");
        return;
      }
      await sendEmailVerification(user);
      setMessage("Verification email sent. Check your inbox and spam folder.");
      setCooldown(60);
    } catch {
      setMessage(
        "Couldn’t send the email. Wait a few minutes, then try again. Make sure Email/Password is enabled in Firebase.",
      );
      setCooldown(60);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen title="Verify your email">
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
        <Card>
          <Label size={26} weight="700">
            Check your inbox
          </Label>
          <Label muted>
            Open the verification email for{" "}
            {firebaseAuth.currentUser?.email || "your account"} and click the
            link. Then return here.
          </Label>
          {Boolean(message) && <Label size={13}>{message}</Label>}
          <Button
            title="I’ve verified my email"
            loading={busy}
            onPress={() => void check()}
          />
          <Button
            title={
              cooldown
                ? `Resend email in ${cooldown}s`
                : "Resend verification email"
            }
            variant="secondary"
            disabled={busy || cooldown > 0}
            onPress={() => void resend()}
          />
          <Button
            title="Use another account"
            variant="ghost"
            disabled={busy}
            onPress={() => {
              void signOut(firebaseAuth)
                .then(() => router.replace("/auth/login"))
                .catch(() => setMessage("Couldn’t sign out. Try again."));
            }}
          />
          <Button
            title="Delete this account"
            variant="ghost"
            disabled={busy}
            onPress={() => router.push("/delete-account")}
          />
        </Card>
      </View>
    </Screen>
  );
}
