import { usesGoogleOnly } from "../lib/googleLogin";
import { useRef, useState } from "react";
import { Linking } from "react-native";
import { router } from "expo-router";
import { Screen, Card, Label, Input, Button } from "../components/ui";
import { firebaseAuth } from "../lib/firebase";
import { mockMode, brand } from "../constants/brand";
import {
  confirmDeletionSession,
  deleteAccount,
} from "../services/accountDeletion";
export default function DeleteAccount() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState("");
  const token = useRef<string | null>(null);
  const user = firebaseAuth.currentUser;
  async function remove() {
    if (busy || confirmation !== "DELETE") return;
    setBusy(true);
    setError("");
    try {
      if (!token.current)
        token.current = await confirmDeletionSession(password);
      setPassword("");
      setStarted(true);
      await deleteAccount(token.current);
      token.current = null;
      router.replace("/auth/welcome");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Couldn’t finish deletion. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen
      title="Delete account"
      subtitle="Permanently remove your InvoiceFlow account"
      back
    >
      <Card>
        <Label size={21} weight="700">
          Export anything you need first
        </Label>
        <Label>
          Deletion permanently removes your InvoiceFlow login, business
          workspaces, client details, invoices, payments, expenses, reminder
          settings, uploaded business assets and trial/subscription profile. It
          cannot be undone.
        </Label>
        <Label>
          PDFs and CSVs you already exported or sent remain wherever you or
          their recipients saved them. Store payment records and provider
          backups may remain under their retention rules.
        </Label>
        <Label weight="700">
          Deletion also stops linked Razorpay automatic renewals.
        </Label>
        <Label>
          Future Razorpay renewals are canceled during cleanup. Past payments
          are not automatically refunded. Pay-once plans have no recurring
          charge. You can request deletion without an active subscription.
        </Label>
        <Button
          title="View subscription"
          variant="secondary"
          onPress={() => router.push("/subscription")}
        />
        <Label weight="700">
          Bought through Gumroad? Cancel renewal there first.
        </Label>
        <Label>
          Deleting InvoiceFlow does not cancel a Gumroad membership or refund
          its payments. Use “Manage membership” in your Gumroad receipt before
          deleting your account. Your linked licence information is removed from
          InvoiceFlow during deletion.
        </Label>
      </Card>
      <Card>
        {mockMode ? (
          <Label>
            Demo mode has no cloud account to delete. Use Reset demo data in
            Settings.
          </Label>
        ) : user || started ? (
          <>
            <Label>{user?.email || "Account deletion in progress"}</Label>
            {!started && !usesGoogleOnly(user) && (
              <Input
                label="Confirm your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
            )}
            <Input
              label="Type DELETE to confirm"
              value={confirmation}
              onChangeText={setConfirmation}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {Boolean(error) && <Label>{error}</Label>}
            {busy && (
              <Label>
                Deleting your account. Keep this screen open until the request
                completes.
              </Label>
            )}
            {started && !busy && (
              <Label>
                Your deletion request may have started. Retrying continues the
                same request.
              </Label>
            )}
            <Button
              title={
                started ? "Retry deletion" : "Delete my account permanently"
              }
              variant="danger"
              loading={busy}
              disabled={
                confirmation !== "DELETE" ||
                (!started && !usesGoogleOnly(user) && !password)
              }
              onPress={() => void remove()}
            />
          </>
        ) : (
          <>
            <Label>
              Sign in to delete your account. If you cannot sign in, request
              deletion using the support email below.
            </Label>
            <Button
              title="Sign in"
              onPress={() => router.push("/auth/login")}
            />
          </>
        )}
        <Button
          title="Get deletion help"
          variant="ghost"
          onPress={() =>
            void Linking.openURL(
              `mailto:${brand.support}?subject=InvoiceFlow%20account%20deletion%20request`,
            )
          }
        />
      </Card>
    </Screen>
  );
}
