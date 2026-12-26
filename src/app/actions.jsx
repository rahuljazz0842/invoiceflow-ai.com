import { useState } from "react";
import { Button } from "../components/ui/button";
import { Field } from "../components/ui/workspace";
import { paymentMethods } from "./constants/brand";
import { emailInvoice } from "./documents";
import { saveEntity } from "./services/repository";
import { balance, date, daysLate, money, renderTemplate, round, todayISO, uid } from "./utils/finance";
import { Fields } from "./forms";

export function PaymentForm({ invoice, remaining, busy, onSave }) {
  const [amount, setAmount] = useState(String(remaining));
  const [id] = useState(uid);
  return <form onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({ id, businessId: invoice.businessId, invoiceId: invoice.id, amount: round(Number(amount)),
      date: form.get("date"), method: form.get("method"), reference: form.get("reference") });
  }}>
    <p className="muted">Balance due {money(remaining, invoice.currency)}</p>
    <div className="form-grid">
      <div className="payment-amount">
        <Field label="Amount received" type="number" min="0.01" max={remaining} step="0.01" value={amount} onChange={event => setAmount(event.target.value)} required />
        <button className="payment-balance-shortcut" type="button" disabled={busy || Number(amount) === remaining} onClick={() => setAmount(String(remaining))}>Use remaining balance</button>
      </div>
      <Field label="Payment date" name="date" type="date" defaultValue={todayISO()} min={invoice.issueDate} max={todayISO()} required />
      <Field label="Payment method" name="method" options={paymentMethods} />
      <Field label="Reference" name="reference" />
    </div>
    <Button className="mt-4" disabled={busy}>{busy ? "Recording…" : "Record payment"}</Button>
  </form>;
}

export function EmailForm({ invoice, data, reminder, busy, act }) {
  const client = data.clients.find(c => c.id === invoice.clientId);
  const due = money(balance(invoice, data.payments), invoice.currency);
  const variables = {
    invoice_number: invoice.number, client_name: client?.name || "there", amount: due, due_date: date(invoice.dueDate),
    business_name: data.business.name, days_overdue: String(daysLate(invoice)),
  };
  const [draft, setDraft] = useState({
    recipient: client?.email || "", subject: `${reminder ? "Payment reminder" : "Invoice"} ${invoice.number} from ${data.business.name}`,
    message: `Hi ${variables.client_name},\n\n${reminder ? "A friendly reminder about" : "Please see the attached"} invoice ${invoice.number} for ${due}, due ${variables.due_date}.\n\nThank you,\n${data.business.name}`,
    templateId: "",
  });
  const [delivered, setDelivered] = useState(false);
  const [reminderId] = useState(uid);
  function choose(templateId) {
    const template = data.templates.find(item => item.id === templateId);
    setDraft(current => template ? { ...current, templateId, subject: renderTemplate(template.subject, variables),
      message: renderTemplate(template.body, variables) } : { ...current, templateId: "" });
  }
  return <form onSubmit={event => {
    event.preventDefault();
    void act(async () => {
      if (!delivered) {
        await emailInvoice(invoice, draft);
        setDelivered(true);
      }
      if (reminder) {
        try {
          await saveEntity("reminders", { id: reminderId, businessId: invoice.businessId, invoiceId: invoice.id,
            date: todayISO(), templateId: draft.templateId || data.templates[0]?.id || "", status: "sent" });
        } catch {
          throw new Error("Email was accepted, but the reminder history could not be saved. Retry to save history without sending another email.");
        }
      }
    }, reminder ? "Reminder sent." : "Invoice email sent.");
  }}>
    {reminder && data.templates.length > 0 && <Field label="Reminder template" options={[["", "Write your own"], ...data.templates.map(t => [t.id, t.name])]}
      value={draft.templateId} onChange={event => choose(event.target.value)} disabled={delivered} />}
    <fieldset className="auth-form" disabled={delivered}><Fields value={draft} set={(key, value) => setDraft(current => ({ ...current, [key]: value }))}
      specs={[["recipient", "Recipient", { type: "email", required: true }], ["subject", "Subject", { required: true }], ["message", "Message", { multiline: true, required: true }]]} /></fieldset>
    <Button className="mt-4" disabled={busy}>{busy ? "Working…" : delivered ? "Save reminder history" : "Send email"}</Button>
  </form>;
}
