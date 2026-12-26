import { useState } from "react";
import { Button } from "../components/ui/button";
import { Field } from "../components/ui/workspace";
import { categories, currencies, paymentMethods } from "./constants/brand";
import { money, offsetDate, round, summary, todayISO, uid } from "./utils/finance";
import { printInvoice } from "./documents";

export const businessFields = [
  ["name", "Business name", { required: true }], ["ownerName", "Owner name"], ["type", "Business type"],
  ["country", "Country"], ["currency", "Currency", { options: currencies }], ["email", "Email", { type: "email" }],
  ["phone", "Phone", { type: "tel" }], ["website", "Website"], ["address", "Business address", { multiline: true }],
  ["prefix", "Invoice prefix"], ["nextNumber", "Next invoice number", { type: "number", min: 1, max: 999999999 }],
  ["padding", "Invoice number digits", { type: "number", min: 1, max: 8 }], ["terms", "Payment terms in days", { type: "number", min: 0, max: 365 }],
  ["tax", "Default tax %", { type: "number", min: 0, max: 100, step: "0.01" }], ["taxName", "Tax label"],
  ["taxNumber", "Tax registration number"], ["notes", "Default notes", { multiline: true }],
  ["paymentInstructions", "Payment instructions", { multiline: true }],
];
export const clientFields = [
  ["name", "Client name", { required: true }], ["company", "Company"], ["email", "Email", { type: "email" }],
  ["phone", "Phone", { type: "tel" }], ["country", "Country"], ["taxNumber", "Tax registration number"],
  ["address", "Billing address", { multiline: true }], ["notes", "Notes", { multiline: true }],
];
export const expenseFields = [
  ["title", "Expense title", { required: true }], ["amount", "Amount", { type: "number", min: 0.01, max: 1000000000, step: "0.01", required: true }],
  ["date", "Expense date", { type: "date", max: todayISO(), required: true }], ["category", "Category", { options: categories }],
  ["method", "Payment method", { options: paymentMethods }], ["vendor", "Vendor"], ["description", "Description", { multiline: true }],
];
export const blankBusiness = email => ({
  id: uid(), name: "", email, ownerName: "", country: "India", type: "Freelancer", currency: "INR", address: "", phone: "",
  website: "", prefix: "INV-", nextNumber: 1, padding: 4, terms: 15, tax: 0, taxName: "GST", taxNumber: "",
  notes: "", paymentInstructions: "",
});
export const blankLine = tax => ({ id: uid(), description: "", quantity: 1, rate: 0, tax, hsn: "", unit: "", discount: 0 });
export const invoiceNumber = b => b.prefix + String(b.nextNumber).padStart(b.padding, "0");
export const blankInvoice = (b, clientId = "") => ({
  id: uid(), businessId: b.id, clientId, number: invoiceNumber(b), issueDate: todayISO(), dueDate: offsetDate(b.terms),
  currency: b.currency, po: "", items: [blankLine(b.tax)], discountType: "fixed", discount: 0, notes: b.notes,
  terms: "", status: "Draft", subject: "", docType: "Invoice", gstSplit: "none", charges: [], roundOff: false, paymentInstructions: b.paymentInstructions,
});

export function Fields({ specs, value, set }) {
  return specs.map(([key, label, props]) => <Field key={key} label={label} value={value[key] ?? ""} onChange={event => {
    const current = event.target.value;
    set(key, props?.type === "number" && current !== "" ? Number(current) : current);
  }} {...props} />);
}

const setupSteps = [
  ["Business and owner", ["name", "ownerName"]],
  ["Business type", ["type"]],
  ["Country", ["country"]],
  ["Default currency", ["currency"]],
  ["Contact details", ["address", "phone", "email", "website"]],
  ["Business logo", []],
];

export function BusinessSetup({ initial, busy, onSave }) {
  const [draft, setDraft] = useState(initial);
  const [step, setStep] = useState(0);
  const [title, keys] = setupSteps[step];
  const last = step === setupSteps.length - 1;
  const specs = keys.map(key => {
    const field = businessFields.find(([name]) => name === key);
    if (["name", "ownerName", "country"].includes(key)) return [key, field[1], { required: true, pattern: ".*\\S.*\\S.*" }];
    if (key === "type") return [key, field[1], { options: ["Freelancer", "Agency", "Consultant", "Small business", "Contractor", "Other"] }];
    return field;
  });
  return <>
    <p className="muted" aria-live="polite">Step {step + 1} of {setupSteps.length}</p>
    <h3>{title}</h3>
    <RecordForm key={step} initial={draft} specs={specs} business={last} busy={busy}
      label={last ? "Open my workspace" : "Continue"} onBack={step ? record => { setDraft(record); setStep(step - 1); } : undefined}
      onSave={record => { if (last) return onSave(record); setDraft(record); setStep(step + 1); }} />
  </>;
}

export function RecordForm({ initial, specs, busy, onSave, onBack, expense = false, business = false, label = "Save" }) {
  const [record, setRecord] = useState(initial);
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const set = (key, value) => setRecord(current => ({ ...current, [key]: value }));
  function read(file) {
    if (!file) return;
    setFileError("");
    if (file.size > 1024 * 1024 || !/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) {
      setFileError("Choose a JPEG, PNG, WebP or PDF receipt under 1 MB.");
      return;
    }
    setReading(true);
    const reader = new FileReader();
    reader.onload = () => set("receipt", reader.result);
    reader.onerror = () => setFileError("The receipt could not be read.");
    reader.onloadend = () => setReading(false);
    reader.readAsDataURL(file);
  }
  return <form onSubmit={event => { event.preventDefault(); if (!reading && !fileError) onSave(record); }}>
    {expense && <p className="muted">Use a clear title, choose the closest category, and attach a receipt for your records. Enter the amount in your business currency.</p>}
    <div className="form-grid"><Fields specs={specs} value={record} set={set} /></div>
    {business && <div className="mt-4 space-y-2">
      {/^data:image\/(png|jpeg|webp);base64,/.test(record.logo || "") && <img src={record.logo} className="max-h-20 max-w-32 object-contain" alt="Current business logo" />}
      <Field label="Business logo (up to 500 KB)" type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
        const file = event.target.files[0];
        if (!file) return;
        setFileError("");
        if (file.size > 500000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) return setFileError("Choose a PNG, JPEG or WebP logo under 500 KB.");
        setReading(true);
        const reader = new FileReader();
        reader.onload = () => set("logo", reader.result);
        reader.onerror = () => setFileError("The logo could not be read.");
        reader.onloadend = () => setReading(false);
        reader.readAsDataURL(file);
      }} />
      {fileError && <p role="alert">{fileError}</p>}
      {(record.logo || fileError) && <Button type="button" variant="outline" onClick={() => { set("logo", undefined); setFileError(""); }}>Clear logo selection</Button>}
    </div>}
    {expense && <div className="mt-4 space-y-2"><Field label="Receipt attachment" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={event => read(event.target.files[0])} />
      {fileError && <p role="alert">{fileError}</p>}
      {(record.receipt || fileError) && <Button type="button" variant="outline" onClick={() => { set("receipt", undefined); setFileError(""); }}>Clear receipt selection</Button>}
    </div>}
    {onBack && <Button type="button" variant="outline" className="mt-5 mr-2" disabled={busy || reading} onClick={() => onBack(record)}>Back</Button>}
    <Button className="mt-5" disabled={busy || reading || Boolean(fileError)}>{busy ? "Saving…" : label}</Button>
  </form>;
}

export function InvoiceForm({ initial, data, onSave, busy, editing }) {
  const [value, setValue] = useState(initial);
  const [advance, setAdvance] = useState(() => ({ id: uid(), amount: "", method: "UPI", reference: "" }));
  const [invoiceError, setInvoiceError] = useState("");
  const [saved, setSaved] = useState(false);
  const set = (key, next) => setValue(current => ({ ...current, [key]: next }));
  const editRow = (key, id, field, next) => setValue(current => ({ ...current,
    [key]: current[key].map(row => row.id === id ? { ...row, [field]: next } : row),
  }));
  const chargeRows = value.charges || [];
  const totals = summary(value);
  return <form onSubmit={event => {
    event.preventDefault();
    const status = event.nativeEvent.submitter?.value || value.status;
    const amount = round(Number(advance.amount || 0));
    setInvoiceError("");
    if (amount > 0 && (status === "Draft" || value.issueDate > todayISO())) {
      setInvoiceError("Issue an invoice dated today or earlier to record an advance.");
      return;
    }
    onSave({ ...value, status }, amount > 0 ? {
      ...advance, amount, invoiceId: value.id, businessId: value.businessId, date: todayISO(),
    } : null, setSaved);
  }}>
    <fieldset disabled={busy || saved}>
    <div className="form-grid"><Fields value={value} set={set} specs={[
      ["clientId", "Client", { options: [["", "Choose a client"], ...data.clients.map(c => [c.id, c.company || c.name])], required: true }],
      ["number", "Invoice number", { required: true }], ["subject", "Subject", { maxLength: 120 }], ["po", "Purchase order"],
      ["issueDate", "Issue date", { type: "date", required: true }], ["dueDate", "Due date", { type: "date", min: value.issueDate, required: true }],
      ["currency", "Currency", { options: currencies }], ["docType", "Document type", { options: ["Invoice", "Tax invoice", "Bill of supply", "Proforma invoice"] }],
      ["gstSplit", "GST treatment", { options: [["none", "Single tax"], ["intra", "CGST + SGST"], ["inter", "IGST"]] }],
    ]} /></div>
    <h3 className="form-section">Line items</h3>
    {value.items.map((row, index) => <fieldset key={row.id} className="row-editor">
      <legend>Item {index + 1}</legend>
      <div className="form-grid"><Fields value={row} set={(key, next) => editRow("items", row.id, key, next)} specs={[
        ["description", "Description", { required: true }], ["quantity", "Quantity", { type: "number", min: 0.001, max: 1000000, step: "any", required: true }],
        ["rate", "Rate", { type: "number", min: 0, max: 1000000000, step: "0.01", required: true }], ["tax", "Tax %", { type: "number", min: 0, max: 100, step: "0.01", required: true }],
        ["discount", "Line discount %", { type: "number", min: 0, max: 100, step: "0.01" }], ["unit", "Unit"], ["hsn", "HSN / SAC", { maxLength: 12 }],
      ]} /></div>
      {value.items.length > 1 && <Button className="mt-2" type="button" variant="outline" onClick={() => set("items", value.items.filter(item => item.id !== row.id))}>Remove item</Button>}
    </fieldset>)}
    <Button type="button" variant="outline" onClick={() => set("items", [...value.items, blankLine(data.business.tax)])}>Add line item</Button>
    <h3 className="form-section">Discounts, charges and notes</h3>
    <div className="form-grid"><Fields value={value} set={set} specs={[
      ["discountType", "Discount type", { options: [["fixed", "Fixed amount"], ["percent", "Percentage"]] }],
      ["discount", "Invoice discount", { type: "number", min: 0, max: value.discountType === "percent" ? 100 : 1000000000, step: "0.01" }],
      ["notes", "Notes", { multiline: true }], ["terms", "Terms and conditions", { multiline: true }], ["paymentInstructions", "Payment instructions", { multiline: true }],
    ]} /></div>
    {chargeRows.map(row => <fieldset key={row.id} className="row-editor"><legend>Extra charge</legend>
      <div className="form-grid"><Fields value={row} set={(key, next) => editRow("charges", row.id, key, next)} specs={[
        ["label", "Charge label", { required: true, maxLength: 80 }], ["amount", "Charge amount", { type: "number", min: 0, max: 1000000000, step: "0.01", required: true }],
      ]} /></div>
      <Button className="mt-2" type="button" variant="outline" onClick={() => set("charges", chargeRows.filter(charge => charge.id !== row.id))}>Remove charge</Button>
    </fieldset>)}
    <div className="actions mt-4">
      <Button type="button" variant="outline" onClick={() => set("charges", [...chargeRows, { id: uid(), label: "", amount: 0 }])}>Add charge</Button>
      <label className="check-field"><input type="checkbox" checked={Boolean(value.roundOff)} onChange={event => set("roundOff", event.target.checked)} /> Round total</label>
    </div>
    {!editing && <><h3 className="form-section">Advance received</h3><div className="form-grid">
      <Fields value={advance} set={(key, next) => setAdvance(current => ({ ...current, [key]: next }))} specs={[
        ["amount", "Advance amount", { type: "number", min: 0, max: totals.total, step: "0.01" }],
        ["method", "Payment method", { options: paymentMethods }], ["reference", "Payment reference"],
      ]} />
    </div><Button type="button" variant="outline" className="mt-2" onClick={() => setAdvance(current => ({ ...current, amount: totals.total }))}>Use full amount</Button></>}
    </fieldset>
    {invoiceError && <p role="alert" className="alert">{invoiceError}</p>}
    <p className="invoice-total">Total <strong>{money(totals.total, value.currency)}</strong></p>
    <div className="actions invoice-dialog-actions">
      {(editing || value.status === "Draft") && <Button variant="outline" disabled={busy || saved}>{editing ? "Save changes" : "Save draft"}</Button>}
      {value.status === "Draft" && <Button value="Sent" disabled={busy}>{saved ? "Retry advance payment" : "Issue invoice"}</Button>}
      <Button type="button" variant="outline" disabled={busy || !value.clientId} onClick={() => {
        try { printInvoice(value, data); } catch (error) { setInvoiceError(error.message); }
      }}>Preview invoice</Button>
    </div>
  </form>;
}

