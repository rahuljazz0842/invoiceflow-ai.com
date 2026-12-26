export type Currency = "INR" | "USD" | "EUR" | "GBP" | "AUD" | "CAD";
export type Status =
  | "Draft"
  | "Sent"
  | "Viewed"
  | "Partially Paid"
  | "Paid"
  | "Overdue"
  | "Cancelled";
export type PaymentMethod =
  | "Bank Transfer"
  | "UPI"
  | "Credit Card"
  | "Debit Card"
  | "Cash"
  | "PayPal"
  | "Stripe"
  | "Other";
export interface Business {
  id: string;
  name: string;
  ownerName: string;
  type: string;
  country: string;
  currency: Currency;
  address: string;
  phone: string;
  email: string;
  website: string;
  logo?: string;
  prefix: string;
  nextNumber: number;
  padding: number;
  terms: number;
  tax: number;
  taxName: string;
  taxNumber: string;
  notes: string;
  paymentInstructions: string;
}
export interface Client {
  id: string;
  businessId: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  taxNumber: string;
  notes: string;
}
export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  tax: number;
  /** HSN (goods) or SAC (services) code, printed on GST invoices. */
  hsn?: string;
  /** Unit of measure such as Nos, Hrs or Kg. */
  unit?: string;
  /** Per-line discount percentage, applied before the invoice discount. */
  discount?: number;
}
export type DocType =
  "Invoice" | "Tax invoice" | "Bill of supply" | "Proforma invoice";
/** How GST is displayed: CGST+SGST (same state), IGST (other state) or a single tax. */
export type GstSplit = "none" | "intra" | "inter";
/** Extra amount added after tax, for example shipping or packaging. Untaxed. */
export interface Charge {
  id: string;
  label: string;
  amount: number;
}
export interface Invoice {
  id: string;
  businessId: string;
  clientId: string;
  number: string;
  issueDate: string;
  dueDate: string;
  currency: Currency;
  po: string;
  items: LineItem[];
  discountType: "fixed" | "percent";
  discount: number;
  notes: string;
  terms: string;
  status: Status;
  subject?: string;
  docType?: DocType;
  gstSplit?: GstSplit;
  charges?: Charge[];
  roundOff?: boolean;
  paymentInstructions?: string;
}
export interface Payment {
  id: string;
  businessId: string;
  invoiceId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  reference: string;
}
export interface Expense {
  id: string;
  businessId: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  vendor: string;
  method: PaymentMethod;
  description: string;
  receipt?: string;
}
export interface ReminderTemplate {
  id: string;
  businessId: string;
  name: string;
  subject: string;
  body: string;
}
export interface ReminderRule {
  id: string;
  businessId: string;
  days: number;
  enabled: boolean;
}
export interface Reminder {
  id: string;
  businessId: string;
  invoiceId: string;
  date: string;
  templateId: string;
  status: "composed" | "sent";
}
export interface Notice {
  id: string;
  businessId: string;
  title: string;
  description: string;
  date: string;
  read: boolean;
}
export interface Activity {
  id: string;
  businessId: string;
  invoiceId?: string;
  title: string;
  date: string;
}
export interface Data {
  business: Business | null;
  clients: Client[];
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  templates: ReminderTemplate[];
  rules: ReminderRule[];
  reminders: Reminder[];
  notifications: Notice[];
  activities: Activity[];
}
