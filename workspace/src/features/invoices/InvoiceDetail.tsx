import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Send,
  Download,
  CreditCard,
  Copy,
  Pencil,
  Trash2,
  BellRing,
  Share2,
} from "@/src/components/icons";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  Badge,
  SectionHeader,
  Modal,
  Input,
  Select,
  ConfirmDialog,
  EmptyState,
  Skeleton,
} from "../../components/ui";
import { useData, useAction } from "../../hooks/useData";
import {
  round,
  balance,
  date,
  invoiceTotal,
  money,
  paid,
  summary,
  taxBreakdown,
  lineNet,
  uid,
  todayISO,
  renderTemplate,
  daysLate,
  status as invoiceStatus,
} from "../../utils/finance";
import {
  saveInvoice,
  removeInvoice,
  recordPayment,
  saveEntity,
} from "../../services/repository";
import { shareInvoice, emailService } from "../../services/documents";
import { paymentMethods } from "../../constants/brand";
import type { PaymentMethod } from "../../types";
import { usePreferences } from "../../store/preferences";
import { isValid, parseISO } from "date-fns";
export default function InvoiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = useData();
  const [pay, setPay] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("Bank Transfer");
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [reference, setReference] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [email, setEmail] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [busy, setBusy] = useState(false);
  const [reminder, setReminder] = useState(false);
  const notify = usePreferences((s) => s.notify);
  const save = useAction(saveInvoice, "Invoice duplicated", () =>
    router.replace("/invoices"),
  );
  const remove = useAction(removeInvoice, "Invoice deleted", () =>
    router.replace("/invoices"),
  );
  const payment = useAction(recordPayment, "Payment recorded", () => {
    setPay(false);
    setAmount("");
  });
  const log = useAction(
    (v: Parameters<typeof saveEntity<"reminders">>[1]) =>
      saveEntity("reminders", v),
    "Reminder activity recorded",
  );
  if (isPending)
    return (
      <Screen title="Invoice">
        <Skeleton />
      </Screen>
    );
  const i = data?.invoices.find((i) => i.id === id);
  if (!i || !data?.business)
    return (
      <Screen title="Invoice not found" back>
        <EmptyState />
      </Screen>
    );
  const b = data.business;
  const client = data.clients.find((c) => c.id === i.clientId);
  const sum = summary(i);
  const taxRows = taxBreakdown(i, b.taxName || "Tax");
  const remaining = balance(i, data.payments);
  const current = invoiceStatus(i, data.payments);
  const showEmail = (isReminder: boolean) => {
    setRecipient(client?.email || "");
    setReminder(isReminder);
    setTemplateId("");
    setSubject(
      `${isReminder ? "Payment reminder" : "Invoice"} ${i.number} from ${b.name}`,
    );
    setMessage(
      `Hi ${client?.name},\n\n${isReminder ? "A friendly reminder about" : "Please find attached"} invoice ${i.number} for ${money(remaining, i.currency)}, due ${date(i.dueDate)}.\n\nThank you,\n${b.name}`,
    );
    setEmail(true);
  };
  const useTemplate = (name: string) => {
    const t = data.templates.find((t) => t.name === name);
    if (!t) return;
    setTemplateId(t.id);
    const values = {
      client_name: client?.name || "",
      business_name: b.name,
      invoice_number: i.number,
      amount: money(remaining, i.currency),
      due_date: date(i.dueDate),
      days_overdue: String(daysLate(i)),
    };
    setSubject(renderTemplate(t.subject, values));
    setMessage(renderTemplate(t.body, values));
  };
  const send = async () => {
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient) ||
      !subject.trim() ||
      !message.trim()
    ) {
      notify("Enter a valid recipient, subject and message.");
      return;
    }
    setBusy(true);
    try {
      const result = await emailService.send({
        recipient,
        subject,
        message,
        invoice: i,
        data,
      });
      if (result === "cancelled") return;
      if (reminder)
        log.mutate({
          id: uid(),
          businessId: b.id,
          invoiceId: i.id,
          date: todayISO(),
          templateId,
          status: result,
        });
      notify(
        result === "sent"
          ? "Email sent."
          : "Email composer closed. Check your mail app to confirm delivery.",
      );
      setEmail(false);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Unable to prepare email.");
    } finally {
      setBusy(false);
    }
  };
  const pdf = async () => {
    setBusy(true);
    try {
      await shareInvoice(i, data);
    } catch {
      notify("Unable to create this PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen
      title={i.number}
      subtitle={`Invoice for ${client?.company || "Client"}`}
      back
      action={<Badge status={current} />}
    >
      <Card>
        <Label muted size={12}>
          INVOICE TOTAL
        </Label>
        <Label size={40} weight="600">
          {money(invoiceTotal(i), i.currency)}
        </Label>
        <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <View>
            <Label muted size={12}>
              Balance due
            </Label>
            <Label size={23} weight="600">
              {money(remaining, i.currency)}
            </Label>
          </View>
          <View>
            <Label muted size={12}>
              Due date
            </Label>
            <Label weight="600">{date(i.dueDate)}</Label>
          </View>
          <View>
            <Label muted size={12}>
              Amount paid
            </Label>
            <Label weight="600">
              {money(paid(i, data.payments), i.currency)}
            </Label>
          </View>
        </Row>
        <Row style={{ flexWrap: "wrap" }}>
          <Button
            title="Send invoice"
            icon={Send}
            onPress={() => showEmail(false)}
            disabled={current === "Draft" || current === "Cancelled"}
          />
          <Button
            title="Record payment"
            icon={CreditCard}
            variant="secondary"
            disabled={
              remaining <= 0 || ["Draft", "Cancelled"].includes(current)
            }
            onPress={() => {
              setAmount(String(remaining));
              setPay(true);
            }}
          />
          <Button
            title="Download PDF"
            icon={Download}
            variant="secondary"
            loading={busy}
            onPress={() => void pdf()}
          />
          <Button
            title="Share"
            icon={Share2}
            variant="ghost"
            onPress={() => void pdf()}
          />
        </Row>
        <Row style={{ flexWrap: "wrap" }}>
          <Button
            title="Send reminder"
            icon={BellRing}
            variant="ghost"
            disabled={
              remaining <= 0 || ["Draft", "Cancelled"].includes(current)
            }
            onPress={() => showEmail(true)}
          />
          <Button
            title="Duplicate"
            icon={Copy}
            variant="ghost"
            onPress={() =>
              save.mutate({
                ...i,
                id: uid(),
                number: `${b.prefix}${String(b.nextNumber).padStart(b.padding, "0")}`,
                status: "Draft",
                items: i.items.map((item) => ({ ...item, id: uid() })),
              })
            }
          />
          <Button
            title="Edit"
            icon={Pencil}
            variant="ghost"
            disabled={paid(i, data.payments) > 0}
            onPress={() => router.push(`/invoice/edit?id=${i.id}`)}
          />
          <Button
            title="Delete"
            icon={Trash2}
            variant="danger"
            disabled={paid(i, data.payments) > 0}
            onPress={() => setDeleting(true)}
          />
        </Row>
      </Card>
      <Card>
        <SectionHeader title="Invoice details" />
        <Row style={{ justifyContent: "space-between" }}>
          <Label muted>Issued {date(i.issueDate)}</Label>
          <Label muted>{i.po ? `PO: ${i.po}` : i.currency}</Label>
        </Row>
        {i.items.map((item) => (
          <Row key={item.id} style={{ justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Label weight="500">{item.description}</Label>
              <Label muted size={12}>
                {item.quantity}
                {item.unit ? ` ${item.unit}` : ""} ×{" "}
                {money(item.rate, i.currency)}
                {item.discount ? ` · ${item.discount}% off` : ""} · {item.tax}%
                tax{item.hsn ? ` · HSN/SAC ${item.hsn}` : ""}
              </Label>
            </View>
            <Label weight="600">
              {money(round(lineNet(item)), i.currency)}
            </Label>
          </Row>
        ))}
        {(
          [
            ["Subtotal", sum.subtotal],
            ...(sum.discount ? [["Discount", -sum.discount]] : []),
            ...(taxRows.length
              ? taxRows.map((r) => [r.label, r.amount])
              : [[b.taxName || "Tax", 0]]),
            ...(i.charges ?? [])
              .filter((c) => c.amount > 0)
              .map((c) => [c.label, c.amount]),
            ...(sum.roundOff ? [["Round off", sum.roundOff]] : []),
            ["Total", sum.total],
          ] as [string, number][]
        ).map(([l, v], index) => (
          <Row
            key={`${l}-${index}`}
            style={{ justifyContent: "space-between" }}
          >
            <Label muted>{l}</Label>
            <Label weight="600">{money(Number(v), i.currency)}</Label>
          </Row>
        ))}
        <Label muted size={12}>
          {i.terms}
        </Label>
        <Label size={13}>{i.notes}</Label>
      </Card>
      <Card>
        <SectionHeader title="Activity timeline" />
        {[
          { id: "created", date: i.issueDate, title: "Invoice issued" },
          ...data.activities.filter((a) => a.invoiceId === i.id),
          ...data.reminders
            .filter((r) => r.invoiceId === i.id)
            .map((r) => ({
              id: r.id,
              date: r.date,
              title:
                r.status === "sent"
                  ? "Reminder sent"
                  : "Reminder composed · delivery unconfirmed",
            })),
        ]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((a) => (
            <Row key={a.id}>
              <Label size={12} muted>
                {date(a.date, "dd MMM")}
              </Label>
              <Label size={13}>{a.title}</Label>
            </Row>
          ))}
      </Card>
      <Modal
        visible={pay}
        title="Record a payment"
        onClose={() => setPay(false)}
      >
        <Label muted>Remaining balance: {money(remaining, i.currency)}</Label>
        <Input
          label="Amount received"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />
        <Input
          label="Payment date · YYYY-MM-DD"
          value={paymentDate}
          onChangeText={setPaymentDate}
        />
        <Select
          label="Payment method"
          options={paymentMethods}
          value={method}
          onChange={(s) => setMethod(s as PaymentMethod)}
        />
        <Input
          label="Reference (optional)"
          value={reference}
          onChangeText={setReference}
        />
        <Button
          title="Record payment"
          loading={payment.isPending}
          onPress={() => {
            if (
              !Number.isFinite(Number(amount)) ||
              round(Number(amount)) !== Number(amount) ||
              Number(amount) <= 0 ||
              Number(amount) > remaining
            ) {
              notify("Enter an amount within the remaining balance.");
              return;
            }
            if (
              !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate) ||
              !isValid(parseISO(paymentDate)) ||
              paymentDate > todayISO()
            ) {
              notify("Enter a valid payment date, today or earlier.");
              return;
            }
            payment.mutate({
              id: uid(),
              businessId: b.id,
              invoiceId: i.id,
              amount: Number(amount),
              date: paymentDate,
              method,
              reference,
            });
          }}
        />
        <Button
          title="Mark as paid"
          variant="secondary"
          onPress={() => setAmount(String(remaining))}
        />
      </Modal>
      <Modal
        visible={email}
        title={reminder ? "Compose reminder" : "Send invoice"}
        onClose={() => setEmail(false)}
      >
        {reminder && (
          <Select
            label="Reminder template"
            options={data.templates.map((t) => t.name)}
            value={data.templates.find((t) => t.id === templateId)?.name || ""}
            onChange={useTemplate}
          />
        )}
        <Input
          label="Recipient"
          autoCapitalize="none"
          value={recipient}
          onChangeText={setRecipient}
        />
        <Input label="Subject" value={subject} onChangeText={setSubject} />
        <Input
          label="Message"
          multiline
          value={message}
          onChangeText={setMessage}
        />
        <Label muted size={12}>
          The invoice PDF will be attached. Mobile opens your mail composer; web
          uses your configured email function.
        </Label>
        <Button
          title="Prepare email"
          icon={Send}
          loading={busy}
          onPress={() => void send()}
        />
      </Modal>
      <ConfirmDialog
        visible={deleting}
        title="Delete invoice?"
        description="This permanently removes the invoice and its reminder history. Invoices with payments are protected."
        onClose={() => setDeleting(false)}
        onConfirm={() => remove.mutate(i.id)}
      />
    </Screen>
  );
}
