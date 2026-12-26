import { Platform } from "react-native";
import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isValid, parseISO } from "date-fns";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import {
  Screen,
  Card,
  Input,
  Select,
  Button,
  Label,
  ConfirmDialog,
  Skeleton,
  EmptyState,
} from "../../components/ui";
import { useData, useAction } from "../../hooks/useData";
import { saveEntity, deleteEntity } from "../../services/repository";
import { categories, paymentMethods } from "../../constants/brand";
import { uid, todayISO } from "../../utils/finance";
import type { Expense, PaymentMethod } from "../../types";
import { usePreferences } from "../../store/preferences";
const schema = z.object({
  title: z.string().min(2, "Enter an expense title"),
  category: z.string().min(1),
  amount: z.number().positive("Amount must be positive").max(1000000000),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .refine(
      (s) => isValid(parseISO(s)) && s <= todayISO(),
      "Use a valid date, today or earlier",
    ),
  vendor: z.string(),
  method: z.string(),
  description: z.string(),
});
type Form = z.infer<typeof schema>;
export default function ExpenseEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = useData();
  if (isPending)
    return (
      <Screen title="Expense">
        <Skeleton />
      </Screen>
    );
  if (!data?.business)
    return (
      <Screen title="Expense" back>
        <EmptyState title="Set up your business first" />
      </Screen>
    );
  const expense = data.expenses.find((e) => e.id === id);
  if (id && id !== "new" && !expense)
    return (
      <Screen title="Expense not found" back>
        <EmptyState />
      </Screen>
    );
  return <Editor expense={expense} businessId={data.business.id} />;
}
function Editor({
  expense,
  businessId,
}: {
  expense?: Expense;
  businessId: string;
}) {
  const [receipt, setReceipt] = useState(expense?.receipt);
  const [deleting, setDeleting] = useState(false);
  const notify = usePreferences((s) => s.notify);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: expense || {
      title: "",
      category: "Software",
      amount: 0,
      date: todayISO(),
      vendor: "",
      method: "Bank Transfer",
      description: "",
    },
  });
  const save = useAction(
    (v: Form) =>
      saveEntity("expenses", {
        ...v,
        method: v.method as PaymentMethod,
        id: expense?.id || uid(),
        businessId,
        receipt,
      }),
    "Expense saved",
    () => router.back(),
  );
  const remove = useAction(
    (id: string) => deleteEntity("expenses", id),
    "Expense deleted",
    () => router.replace("/expenses"),
  );
  const upload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if ((asset.size || 0) > 1000000) {
        notify("Choose a receipt smaller than 1 MB.");
        return;
      }
      if (Platform.OS === "web") {
        if (!asset.base64) throw new Error("Missing receipt data");
        setReceipt(asset.base64);
      } else {
        const file = new File(asset.uri);
        const encoded = await file.base64();
        setReceipt(
          `data:${asset.mimeType || "application/pdf"};base64,${encoded}`,
        );
      }
    } catch {
      notify("Unable to attach this file. Try a smaller image or PDF.");
    }
  };
  return (
    <Screen title={expense ? "Edit expense" : "Add expense"} back>
      <Card>
        {(["title", "amount", "date", "vendor", "description"] as const).map(
          (name) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field }) => (
                <Input
                  label={
                    name === "date"
                      ? "Date · YYYY-MM-DD"
                      : name[0].toUpperCase() + name.slice(1)
                  }
                  value={String(field.value)}
                  onChangeText={(s) =>
                    field.onChange(name === "amount" ? Number(s) || 0 : s)
                  }
                  keyboardType={name === "amount" ? "decimal-pad" : "default"}
                  multiline={name === "description"}
                  error={errors[name]?.message}
                />
              )}
            />
          ),
        )}
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Select
              label="Category"
              value={field.value}
              options={categories}
              onChange={field.onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="method"
          render={({ field }) => (
            <Select
              label="Payment method"
              value={field.value}
              options={paymentMethods}
              onChange={field.onChange}
            />
          )}
        />
        <Button
          title={receipt ? "Replace receipt" : "Attach receipt"}
          variant="secondary"
          onPress={() => void upload()}
        />
        {receipt && (
          <>
            <Label muted size={12}>
              Receipt attached. Stored with this expense.
            </Label>
            <Button
              title="Remove attachment"
              variant="ghost"
              onPress={() => setReceipt(undefined)}
            />
          </>
        )}
        <Button
          title="Save expense"
          loading={save.isPending}
          onPress={() => void handleSubmit((v) => save.mutate(v))()}
        />
        {expense && (
          <Button
            title="Delete expense"
            variant="danger"
            onPress={() => setDeleting(true)}
          />
        )}
      </Card>
      <ConfirmDialog
        visible={deleting}
        title="Delete expense?"
        description="This expense and its attachment will be permanently removed."
        onClose={() => setDeleting(false)}
        onConfirm={() => expense && remove.mutate(expense.id)}
      />
    </Screen>
  );
}
