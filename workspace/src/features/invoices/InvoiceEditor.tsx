import { useMemo, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Eye, Plus, Trash2, UserPlus } from "@/src/components/icons";
import { useForm, Controller, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from "date-fns";
import {
  Screen,
  Card,
  Label,
  Row,
  Input,
  Select,
  Button,
  Chips,
  Skeleton,
  EmptyState,
  SectionHeader,
} from "../../components/ui";
import { useData, useAction } from "../../hooks/useData";
import { recordPayment, saveInvoice } from "../../services/repository";
import { shareInvoice } from "../../services/documents";
import { currencies, paymentMethods } from "../../constants/brand";
import { usePreferences } from "../../store/preferences";
import {
  summary,
  taxBreakdown,
  totals,
  lineNet,
  round,
  offsetDate,
  todayISO,
  uid,
  money,
} from "../../utils/finance";
import type {
  Business,
  Currency,
  Invoice,
  LineItem,
  Payment,
  PaymentMethod,
} from "../../types";

const docTypes = [
  "Invoice",
  "Tax invoice",
  "Bill of supply",
  "Proforma invoice",
] as const;
const gstOptions = {
  none: "Single tax line",
  intra: "CGST + SGST (same state)",
  inter: "IGST (other state)",
} as const;
const units = [
  "None",
  "Nos",
  "Hrs",
  "Days",
  "Months",
  "Kg",
  "Litre",
  "Metre",
  "Box",
  "Set",
];
const dueTerms = [
  ["Due on receipt", 0],
  ["Net 7", 7],
  ["Net 15", 15],
  ["Net 30", 30],
  ["Net 45", 45],
  ["Net 60", 60],
] as const;
const chargeNames = ["Shipping", "Packaging", "Handling", "Other"];
const termSnippets: Record<string, string> = {
  "Late fee 2%/month":
    "A late fee of 2% per month applies to overdue balances.",
  "No returns": "Goods once sold will not be taken back or exchanged.",
  Jurisdiction: "Subject to the jurisdiction of the seller's city courts.",
};
const validDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((s) => isValid(parseISO(s)), "Enter a valid date");
const schema = z
  .object({
    clientId: z.string().min(1, "Choose a client"),
    number: z.string().min(1, "Invoice number is required"),
    subject: z.string().max(120, "Keep the subject under 120 characters"),
    docType: z.enum(docTypes),
    gstSplit: z.enum(["none", "intra", "inter"]),
    issueDate: validDate,
    dueDate: validDate,
    currency: z.enum(["INR", "USD", "EUR", "GBP", "AUD", "CAD"]),
    po: z.string(),
    items: z
      .array(
        z.object({
          id: z.string(),
          description: z.string().min(1, "Describe this item"),
          quantity: z
            .number()
            .positive("Quantity must be positive")
            .max(1000000),
          rate: z.number().min(0).max(1000000000),
          tax: z.number().min(0).max(100),
          hsn: z.string().max(12, "Up to 12 characters"),
          unit: z.string(),
          discount: z.number().min(0).max(100, "Maximum 100%"),
        }),
      )
      .min(1, "Add at least one item"),
    charges: z.array(
      z.object({
        id: z.string(),
        label: z.string().min(1, "Name this charge").max(80),
        amount: z.number().min(0).max(1000000000),
      }),
    ),
    roundOff: z.boolean(),
    discountType: z.enum(["fixed", "percent"]),
    discount: z.number().min(0),
    notes: z.string(),
    terms: z.string(),
    paymentInstructions: z.string(),
  })
  .refine((v) => v.dueDate >= v.issueDate, {
    path: ["dueDate"],
    message: "Due date cannot precede issue date",
  })
  .refine((v) => v.discountType !== "percent" || v.discount <= 100, {
    path: ["discount"],
    message: "Discount cannot exceed 100%",
  })
  .refine(
    (v) =>
      v.discountType !== "fixed" ||
      v.discount <= totals(v.items, "fixed", 0).subtotal,
    { path: ["discount"], message: "Discount cannot exceed subtotal" },
  );
type Form = z.infer<typeof schema>;

const blankItem = (b: Business): Form["items"][number] => ({
  id: uid(),
  description: "",
  quantity: 1,
  rate: 0,
  tax: b.tax,
  hsn: "",
  unit: "",
  discount: 0,
});
const fromInvoice = (i: Invoice, base: Form): Form => ({
  ...base,
  ...i,
  subject: i.subject ?? "",
  docType: i.docType ?? "Invoice",
  gstSplit: i.gstSplit ?? "none",
  items: i.items.map((item) => ({
    ...item,
    hsn: item.hsn ?? "",
    unit: item.unit ?? "",
    discount: item.discount ?? 0,
  })),
  charges: i.charges ?? [],
  roundOff: i.roundOff ?? false,
  paymentInstructions: i.paymentInstructions ?? base.paymentInstructions,
});

interface Submission {
  invoice: Invoice;
  advance?: Payment;
}
/** Saves the invoice and, when requested, records the advance received. */
async function submitInvoice({ invoice, advance }: Submission) {
  await saveInvoice(invoice);
  if (advance) await recordPayment(advance);
}

export default function InvoiceEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = useData();
  if (isPending)
    return (
      <Screen title="Invoice">
        <Skeleton />
      </Screen>
    );
  if (!data?.business)
    return (
      <Screen title="Invoice">
        <EmptyState
          title="Set up your business first"
          action="Set up business"
          onAction={() => router.push("/onboarding")}
        />
      </Screen>
    );
  const invoice = data.invoices.find((i) => i.id === id);
  if (id && id !== "new" && !invoice)
    return (
      <Screen title="Invoice not found" back>
        <EmptyState />
      </Screen>
    );
  if (invoice && data.payments.some((p) => p.invoiceId === invoice.id))
    return (
      <Screen title="Invoice is locked" back>
        <Label>
          Invoices with payments are kept intact for your records. Use Duplicate
          on the invoice detail screen to create a new version.
        </Label>
      </Screen>
    );
  return <Editor key={id} data={data} invoice={invoice} />;
}
function Editor({
  data,
  invoice,
}: {
  data: NonNullable<ReturnType<typeof useData>["data"]>;
  invoice?: Invoice;
}) {
  const b = data.business!;
  const gst = b.currency === "INR" || /gst/i.test(b.taxName || "");
  const notify = usePreferences((s) => s.notify);
  const [mode, setMode] = useState<"Draft" | "Sent">("Draft");
  // Stable across retries so a failed advance payment never duplicates the invoice.
  const [newId] = useState(uid);
  const invoiceId = invoice?.id ?? newId;
  const [advance, setAdvance] = useState<{
    amount: string;
    method: PaymentMethod;
    reference: string;
  }>({ amount: "", method: "UPI", reference: "" });
  const base: Form = {
    clientId: "",
    number: `${b.prefix}${String(b.nextNumber).padStart(b.padding, "0")}`,
    subject: "",
    docType: gst && b.taxNumber ? "Tax invoice" : "Invoice",
    gstSplit: "none",
    issueDate: todayISO(),
    dueDate: offsetDate(b.terms),
    currency: b.currency,
    po: "",
    items: [blankItem(b)],
    charges: [],
    roundOff: false,
    discountType: "fixed",
    discount: 0,
    notes: b.notes,
    terms: `Payment due within ${b.terms} days.`,
    paymentInstructions: b.paymentInstructions,
  };
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: invoice ? fromInvoice(invoice, base) : base,
  });
  const itemFields = useFieldArray({ control, name: "items" });
  const chargeFields = useFieldArray({ control, name: "charges" });
  const values = useWatch({ control }) as Form;
  const items = values.items ?? [];
  const charges = values.charges ?? [];
  const sum = summary({ ...values, items, charges });
  const taxRows = taxBreakdown(
    { ...values, items, charges },
    b.taxName || "Tax",
  );
  const advanceAmount = Number(advance.amount) || 0;
  const client = data.clients.find((c) => c.id === values.clientId);
  const save = useAction(submitInvoice, "Invoice saved", () => router.back());

  // Items already used on earlier invoices, newest first, for one-tap reuse.
  const known = useMemo(() => {
    const seen = new Set<string>();
    const out: LineItem[] = [];
    for (const past of data.invoices)
      for (const item of past.items) {
        const key = item.description.trim().toLowerCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          out.push(item);
        }
      }
    return out.slice(0, 8);
  }, [data.invoices]);

  const issue = parseISO(values.issueDate);
  const dueGap = isValid(issue)
    ? differenceInCalendarDays(parseISO(values.dueDate), issue)
    : NaN;
  const dueTerm = dueTerms.find((t) => t[1] === dueGap)?.[0] ?? "";
  const chooseTerm = (label: string) => {
    const days = dueTerms.find((t) => t[0] === label)?.[1];
    if (days === undefined || !isValid(issue)) return;
    setValue("dueDate", format(addDays(issue, days), "yyyy-MM-dd"), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };
  const reuse = (index: number, description: string) => {
    const match = known.find((k) => k.description === description);
    if (!match) return;
    itemFields.update(index, {
      id: items[index]?.id ?? uid(),
      description: match.description,
      quantity: items[index]?.quantity || 1,
      rate: match.rate,
      tax: match.tax,
      hsn: match.hsn ?? "",
      unit: match.unit ?? "",
      discount: match.discount ?? 0,
    });
  };

  const build = (v: Form, status: Invoice["status"]): Invoice => ({
    ...v,
    id: invoiceId,
    businessId: b.id,
    status,
  });
  const invalid = () => notify("Please fix the highlighted fields.");
  const submit = (status: Invoice["status"]) => {
    setMode(status === "Draft" ? "Draft" : "Sent");
    void handleSubmit((v) => {
      if (advanceAmount > 0) {
        if (status === "Draft")
          return notify("Save as sent to record an advance payment.");
        if (advanceAmount > summary(v).total)
          return notify("Advance cannot exceed the invoice total.");
      }
      save.mutate({
        invoice: build(v, status),
        advance:
          advanceAmount > 0
            ? {
                id: uid(),
                businessId: b.id,
                invoiceId,
                amount: round(advanceAmount),
                date: todayISO(),
                method: advance.method,
                reference: advance.reference,
              }
            : undefined,
      });
    }, invalid)();
  };
  const sendStatus: Invoice["status"] =
    invoice?.status === "Viewed" ? "Viewed" : "Sent";
  const preview = () =>
    void handleSubmit(async (v) => {
      try {
        await shareInvoice(build(v, invoice?.status || "Draft"), data);
      } catch (e) {
        notify(e instanceof Error ? e.message : "Couldn’t open the preview.");
      }
    }, invalid)();

  const field = (
    name:
      | "number"
      | "subject"
      | "issueDate"
      | "dueDate"
      | "po"
      | "notes"
      | "terms"
      | "paymentInstructions",
    label: string,
    multiline = false,
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange } }) => (
        <Input
          label={label}
          value={value}
          onChangeText={onChange}
          multiline={multiline}
          error={errors[name]?.message}
        />
      )}
    />
  );
  const money1 = (n: number) => money(n, values.currency as Currency);
  const summaryRows: [string, number, boolean?][] = [
    ["Subtotal", sum.subtotal],
    ...(sum.discount
      ? ([["Discount", -sum.discount]] as [string, number][])
      : []),
    ...(taxRows.length
      ? taxRows.map((r): [string, number] => [r.label, r.amount])
      : ([[b.taxName || "Tax", 0]] as [string, number][])),
    ...charges
      .filter((c) => c.amount > 0)
      .map((c): [string, number] => [c.label || "Charge", c.amount]),
    ...(sum.roundOff
      ? ([["Round off", sum.roundOff]] as [string, number][])
      : []),
    ["Total due", sum.total, true],
    ...(advanceAmount > 0
      ? ([
          ["Advance received", -advanceAmount],
          ["Balance due", Math.max(0, round(sum.total - advanceAmount)), true],
        ] as [string, number, boolean?][])
      : []),
  ];

  return (
    <Screen
      title={invoice ? "Edit invoice" : "Create invoice"}
      subtitle="A few details. A professional first impression."
      footer={
        <Row style={{ justifyContent: "space-between" }}>
          <View>
            <Label size={11} muted>
              Total due
            </Label>
            <Label size={21} weight="700">
              {money1(sum.total)}
            </Label>
          </View>
          <Button
            title="Save invoice"
            loading={save.isPending}
            onPress={() => submit(invoice?.status || "Draft")}
          />
        </Row>
      }
      back
    >
      <Card>
        <SectionHeader
          title="01  Client"
          action="Add new client"
          onAction={() => router.push("/client/new")}
        />
        <Controller
          control={control}
          name="clientId"
          render={({ field }) => (
            <>
              <Select
                label="Bill to"
                value={
                  data.clients.find((c) => c.id === field.value)?.company || ""
                }
                options={data.clients.map((c) => c.company || c.name)}
                onChange={(s) =>
                  field.onChange(
                    data.clients.find((c) => (c.company || c.name) === s)?.id ||
                      "",
                  )
                }
              />
              {errors.clientId && (
                <Label size={12}>{errors.clientId.message}</Label>
              )}
            </>
          )}
        />
        {client && (
          <View style={{ gap: 2 }}>
            <Label weight="600">{client.company || client.name}</Label>
            {[client.name, client.email, client.phone, client.address]
              .filter(Boolean)
              .map((line) => (
                <Label key={line} muted size={12}>
                  {line}
                </Label>
              ))}
            {client.taxNumber ? (
              <Label muted size={12}>
                Tax ID: {client.taxNumber}
              </Label>
            ) : null}
          </View>
        )}
        {!data.clients.length && (
          <Button
            title="Add your first client"
            variant="secondary"
            icon={UserPlus}
            onPress={() => router.push("/client/new")}
          />
        )}
      </Card>
      <Card>
        <SectionHeader title="02  Invoice details" />
        <Controller
          control={control}
          name="docType"
          render={({ field }) => (
            <Select
              label="Document type"
              value={field.value}
              options={docTypes}
              onChange={field.onChange}
            />
          )}
        />
        {field("number", "Invoice number")}
        {field("subject", "Subject or project (optional)")}
        <Row style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            {field("issueDate", "Issue date · YYYY-MM-DD")}
          </View>
          <View style={{ flex: 1 }}>
            {field("dueDate", "Due date · YYYY-MM-DD")}
          </View>
        </Row>
        <Chips
          options={dueTerms.map((t) => t[0])}
          value={dueTerm}
          onChange={chooseTerm}
        />
        <Controller
          control={control}
          name="currency"
          render={({ field }) => (
            <Select
              label="Currency"
              value={field.value}
              options={currencies}
              onChange={field.onChange}
            />
          )}
        />
        {gst && (
          <Controller
            control={control}
            name="gstSplit"
            render={({ field }) => (
              <Select
                label="GST display"
                value={gstOptions[field.value]}
                options={Object.values(gstOptions)}
                onChange={(s) =>
                  field.onChange(
                    (
                      Object.keys(gstOptions) as (keyof typeof gstOptions)[]
                    ).find((k) => gstOptions[k] === s) ?? "none",
                  )
                }
              />
            )}
          />
        )}
        {field("po", "Purchase order (optional)")}
      </Card>
      <Card>
        <SectionHeader title="03  Line items" />
        {itemFields.fields.map((item, index) => (
          <View key={item.id} style={{ gap: 12 }}>
            <Row>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name={`items.${index}.description`}
                  render={({ field }) => (
                    <Input
                      label={`Item ${index + 1}`}
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder="What did you work on?"
                      error={errors.items?.[index]?.description?.message}
                    />
                  )}
                />
              </View>
              {itemFields.fields.length > 1 && (
                <Button
                  title="Remove"
                  icon={Trash2}
                  variant="ghost"
                  onPress={() => itemFields.remove(index)}
                />
              )}
            </Row>
            {!items[index]?.description && known.length > 0 && (
              <Chips
                options={known.map((k) => k.description)}
                value=""
                onChange={(d) => reuse(index, d)}
              />
            )}
            <Row style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name={`items.${index}.quantity`}
                  render={({ field }) => (
                    <Input
                      label="Quantity"
                      keyboardType="decimal-pad"
                      value={String(field.value)}
                      onChangeText={(s) => field.onChange(Number(s) || 0)}
                      error={errors.items?.[index]?.quantity?.message}
                    />
                  )}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name={`items.${index}.unit`}
                  render={({ field }) => (
                    <Select
                      label="Unit"
                      value={field.value || "None"}
                      options={units}
                      onChange={(s) => field.onChange(s === "None" ? "" : s)}
                    />
                  )}
                />
              </View>
            </Row>
            <Row style={{ alignItems: "flex-start" }}>
              {(["rate", "discount"] as const).map((key) => (
                <View key={key} style={{ flex: 1 }}>
                  <Controller
                    control={control}
                    name={`items.${index}.${key}`}
                    render={({ field }) => (
                      <Input
                        label={key === "rate" ? "Rate" : "Discount %"}
                        keyboardType="decimal-pad"
                        value={String(field.value)}
                        onChangeText={(s) => field.onChange(Number(s) || 0)}
                        error={errors.items?.[index]?.[key]?.message}
                      />
                    )}
                  />
                </View>
              ))}
            </Row>
            <Row style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name={`items.${index}.tax`}
                  render={({ field }) => (
                    <Input
                      label="Tax %"
                      keyboardType="decimal-pad"
                      value={String(field.value)}
                      onChangeText={(s) => field.onChange(Number(s) || 0)}
                      error={errors.items?.[index]?.tax?.message}
                    />
                  )}
                />
              </View>
              {gst && (
                <View style={{ flex: 1 }}>
                  <Controller
                    control={control}
                    name={`items.${index}.hsn`}
                    render={({ field }) => (
                      <Input
                        label="HSN / SAC"
                        keyboardType="number-pad"
                        value={field.value}
                        onChangeText={field.onChange}
                        error={errors.items?.[index]?.hsn?.message}
                      />
                    )}
                  />
                </View>
              )}
            </Row>
            <Label muted size={12}>
              Line amount:{" "}
              {items[index] ? money1(round(lineNet(items[index]))) : ""}
            </Label>
          </View>
        ))}
        <Button
          title="Add line item"
          icon={Plus}
          variant="secondary"
          onPress={() => itemFields.append(blankItem(b))}
        />
      </Card>
      <Card>
        <SectionHeader
          title="04  Additional charges"
          subtitle="Added after tax, such as shipping or packaging."
        />
        {chargeFields.fields.map((charge, index) => (
          <Row key={charge.id} style={{ alignItems: "flex-start" }}>
            <View style={{ flex: 2 }}>
              <Controller
                control={control}
                name={`charges.${index}.label`}
                render={({ field }) => (
                  <Input
                    label="Charge"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.charges?.[index]?.label?.message}
                  />
                )}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Controller
                control={control}
                name={`charges.${index}.amount`}
                render={({ field }) => (
                  <Input
                    label="Amount"
                    keyboardType="decimal-pad"
                    value={String(field.value)}
                    onChangeText={(s) => field.onChange(Number(s) || 0)}
                    error={errors.charges?.[index]?.amount?.message}
                  />
                )}
              />
            </View>
            <Button
              title="Remove"
              icon={Trash2}
              variant="ghost"
              onPress={() => chargeFields.remove(index)}
            />
          </Row>
        ))}
        <Chips
          options={chargeNames}
          value=""
          onChange={(label) =>
            chargeFields.append({ id: uid(), label, amount: 0 })
          }
        />
      </Card>
      <Card>
        <SectionHeader title="05  Discount & rounding" />
        <Controller
          control={control}
          name="discountType"
          render={({ field }) => (
            <Select
              label="Discount type"
              value={field.value === "fixed" ? "Fixed amount" : "Percentage"}
              options={["Fixed amount", "Percentage"]}
              onChange={(s) =>
                field.onChange(s === "Percentage" ? "percent" : "fixed")
              }
            />
          )}
        />
        <Controller
          control={control}
          name="discount"
          render={({ field }) => (
            <Input
              label="Discount"
              value={String(field.value)}
              keyboardType="decimal-pad"
              onChangeText={(s) => field.onChange(Number(s) || 0)}
              error={errors.discount?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="roundOff"
          render={({ field }) => (
            <Select
              label="Round total to a whole number"
              value={field.value ? "On" : "Off"}
              options={["Off", "On"]}
              onChange={(s) => field.onChange(s === "On")}
            />
          )}
        />
      </Card>
      <Card>
        <SectionHeader title="06  Notes & payment terms" />
        {field("notes", "Notes", true)}
        {field("terms", "Payment terms", true)}
        <Chips
          options={Object.keys(termSnippets)}
          value=""
          onChange={(k) => {
            const current = values.terms?.trim() ?? "";
            setValue(
              "terms",
              current ? `${current}\n${termSnippets[k]}` : termSnippets[k],
              { shouldDirty: true },
            );
          }}
        />
        {field("paymentInstructions", "Bank / UPI payment details", true)}
      </Card>
      <Card>
        <SectionHeader
          title="07  Advance received"
          subtitle="Optional. Recorded when you save and send."
        />
        <Row style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Input
              label="Amount received"
              keyboardType="decimal-pad"
              value={advance.amount}
              onChangeText={(amount) => setAdvance({ ...advance, amount })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Select
              label="Method"
              value={advance.method}
              options={paymentMethods}
              onChange={(method) =>
                setAdvance({ ...advance, method: method as PaymentMethod })
              }
            />
          </View>
        </Row>
        <Input
          label="Reference (optional)"
          value={advance.reference}
          onChangeText={(reference) => setAdvance({ ...advance, reference })}
        />
        <Button
          title="Paid in full"
          variant="ghost"
          onPress={() => setAdvance({ ...advance, amount: String(sum.total) })}
        />
      </Card>
      <Card>
        <SectionHeader title="Invoice summary" />
        {summaryRows.map(([label, value, strong], index) => (
          <Row
            key={`${label}-${index}`}
            style={{ justifyContent: "space-between" }}
          >
            <Label weight={strong ? "700" : "400"}>{label}</Label>
            <Label size={strong ? 24 : 14} weight="600">
              {money1(value)}
            </Label>
          </Row>
        ))}
        <Row style={{ flexWrap: "wrap" }}>
          <Button
            title="Preview PDF"
            variant="ghost"
            icon={Eye}
            onPress={preview}
          />
          <Button
            title="Save draft"
            variant="secondary"
            loading={save.isPending && mode === "Draft"}
            onPress={() => submit("Draft")}
          />
          <Button
            title={invoice ? "Save invoice" : "Save & prepare to send"}
            loading={save.isPending && mode === "Sent"}
            onPress={() => submit(sendStatus)}
          />
        </Row>
        <Label muted size={11}>
          Saving as sent makes this invoice collectible. Open the invoice to
          compose and deliver its PDF.
        </Label>
      </Card>
    </Screen>
  );
}
