import { AppearancePicker } from "../../components/Appearance";
import { useState } from "react";
import { router } from "expo-router";
import { LogOut, Download } from "@/src/components/icons";
import {
  Screen,
  Card,
  Label,
  Input,
  Select,
  Button,
  Row,
  SectionHeader,
  Skeleton,
  Modal,
} from "../../components/ui";
import { useData, useAction } from "../../hooks/useData";
import { usePreferences } from "../../store/preferences";
import { saveBusiness, resetDemo } from "../../services/repository";
import { currencies, mockMode } from "../../constants/brand";
import { supabase } from "../../lib/supabase";
import { firebaseAuth, firebaseEnabled } from "../../lib/firebase";
import { signOut } from "firebase/auth";
import { exportCSV } from "../../services/documents";
import { balance, invoiceTotal, paid, status } from "../../utils/finance";
import { queryClient } from "../../lib/query";
import type { Business, Currency } from "../../types";
export default function Settings() {
  const { data, isPending } = useData();
  const setSession = usePreferences((s) => s.setDemoSession);
  const notify = usePreferences((s) => s.notify);
  const [reset, setReset] = useState(false);
  const save = useAction(saveBusiness, "Settings saved");
  const resetAction = useAction(resetDemo, "Demo workspace restored", () =>
    setReset(false),
  );
  const logout = async () => {
    if (mockMode) setSession(false);
    else {
      const result = firebaseEnabled
        ? await signOut(firebaseAuth)
            .then(() => ({ error: null }))
            .catch(() => ({ error: new Error("Sign out failed") }))
        : await supabase?.auth.signOut();
      if (result?.error) {
        notify("Unable to sign out. Try again.");
        return;
      }
      queryClient.clear();
    }
    router.replace("/auth/welcome");
  };
  const exportData = async (
    kind: "invoices" | "clients" | "payments" | "expenses",
  ) => {
    if (!data) return;
    try {
      const rows =
        kind === "invoices"
          ? data.invoices.map((i) => ({
              number: i.number,
              client: data.clients.find((c) => c.id === i.clientId)?.company,
              issueDate: i.issueDate,
              dueDate: i.dueDate,
              currency: i.currency,
              total: invoiceTotal(i),
              paid: paid(i, data.payments),
              balance: balance(i, data.payments),
              status: status(i, data.payments),
            }))
          : kind === "payments"
            ? data.payments.map((p) => ({
                ...p,
                currency: data.invoices.find((i) => i.id === p.invoiceId)
                  ?.currency,
              }))
            : data[kind].map((r) => {
                const { businessId, ...rest } = r;
                return rest;
              });
      await exportCSV(kind, rows);
    } catch {
      notify("Unable to export this data. Please try again.");
    }
  };
  return (
    <Screen title="Settings" subtitle="A workspace that works your way." back>
      {isPending ? (
        <Skeleton />
      ) : (
        <>
          {data?.business ? (
            <BusinessSettings
              business={data.business}
              onSave={(b) => save.mutate(b)}
              saving={save.isPending}
            />
          ) : (
            <Card>
              <Label>Set up your business to start invoicing.</Label>
              <Button
                title="Set up business"
                onPress={() => router.push("/onboarding")}
              />
            </Card>
          )}
          <Card>
            <SectionHeader title="Reminders" />
            <Button
              title="Schedules & message templates"
              variant="secondary"
              onPress={() => router.push("/reminder-settings")}
            />
          </Card>
          <Card>
            <SectionHeader title="Appearance" />
            <AppearancePicker />
          </Card>
          <Card>
            <SectionHeader title="Export your data" />
            <Label muted size={12}>
              Download a CSV to keep a copy or use your data elsewhere.
            </Label>
            <Row style={{ flexWrap: "wrap" }}>
              {(["invoices", "clients", "payments", "expenses"] as const).map(
                (k) => (
                  <Button
                    key={k}
                    title={k[0].toUpperCase() + k.slice(1)}
                    icon={Download}
                    variant="secondary"
                    onPress={() => void exportData(k)}
                  />
                ),
              )}
            </Row>
          </Card>
          <Card>
            <SectionHeader title="Account" />
            <Button
              title="Change password"
              variant="secondary"
              onPress={() => router.push("/auth/update-password")}
            />
            <Button
              title="Help & legal information"
              variant="ghost"
              onPress={() => router.push("/help")}
            />
            {mockMode && (
              <Button
                title="Reset demo data"
                variant="secondary"
                onPress={() => setReset(true)}
              />
            )}
            {!mockMode && (
              <Button
                title="Delete account"
                variant="danger"
                onPress={() => router.push("/delete-account")}
              />
            )}
            <Button
              title="Sign out"
              icon={LogOut}
              variant="danger"
              onPress={() => void logout()}
            />
          </Card>
        </>
      )}
      <Modal
        visible={reset}
        title="Restore demo workspace?"
        onClose={() => setReset(false)}
      >
        <Label>
          This replaces all local clients, invoices, payments and expenses with
          the original demo records.
        </Label>
        <Button
          title="Restore demo data"
          variant="danger"
          loading={resetAction.isPending}
          onPress={() => resetAction.mutate()}
        />
      </Modal>
    </Screen>
  );
}
function BusinessSettings({
  business,
  onSave,
  saving,
}: {
  business: Business;
  onSave: (b: Business) => void;
  saving: boolean;
}) {
  const [b, setB] = useState(business);
  const notify = usePreferences((s) => s.notify);
  const update = (key: keyof Business, value: string | number) =>
    setB({ ...b, [key]: value });
  return (
    <>
      <Card>
        <SectionHeader
          title="Business information"
          action="Update logo"
          onAction={() => router.push("/onboarding")}
        />
        {(
          [
            "name",
            "ownerName",
            "email",
            "phone",
            "address",
            "website",
            "taxNumber",
          ] as const
        ).map((key) => (
          <Input
            key={key}
            label={
              key === "ownerName"
                ? "Account name"
                : key === "taxNumber"
                  ? "Tax registration number"
                  : key[0].toUpperCase() + key.slice(1)
            }
            value={b[key]}
            onChangeText={(s) => update(key, s)}
          />
        ))}
      </Card>
      <Card>
        <SectionHeader title="Invoice defaults" />
        <Select
          label="Default currency"
          value={b.currency}
          options={currencies}
          onChange={(s) => update("currency", s as Currency)}
        />
        <Label muted size={11}>
          Changing currency changes dashboard reporting and future invoice
          defaults. Existing invoices retain their currency. Existing expenses
          use the business currency; export and reconcile them before changing
          it.
        </Label>
        {(
          [
            "prefix",
            "nextNumber",
            "padding",
            "terms",
            "taxName",
            "tax",
            "notes",
            "paymentInstructions",
          ] as const
        ).map((key) => (
          <Input
            key={key}
            label={
              {
                prefix: "Invoice prefix",
                nextNumber: "Next invoice number",
                padding: "Number padding",
                terms: "Payment terms (days)",
                taxName: "Tax name",
                tax: "Default tax (%)",
                notes: "Default notes",
                paymentInstructions: "Payment instructions",
              }[key]
            }
            value={String(b[key])}
            keyboardType={
              typeof b[key] === "number" ? "decimal-pad" : "default"
            }
            multiline={key === "notes" || key === "paymentInstructions"}
            onChangeText={(s) =>
              update(key, typeof b[key] === "number" ? Number(s) || 0 : s)
            }
          />
        ))}
        <Button
          title="Save business settings"
          loading={saving}
          onPress={() => {
            if (
              b.name.length < 2 ||
              b.ownerName.length < 2 ||
              b.tax < 0 ||
              b.tax > 100 ||
              b.terms < 0 ||
              b.terms > 365 ||
              !Number.isInteger(b.nextNumber) ||
              b.nextNumber < 1 ||
              b.padding < 1 ||
              b.padding > 10 ||
              !Number.isInteger(b.padding)
            ) {
              notify(
                "Check business name, numbering, tax (0–100%) and payment terms (0–365 days).",
              );
              return;
            }
            onSave(b);
          }}
        />
      </Card>
    </>
  );
}
