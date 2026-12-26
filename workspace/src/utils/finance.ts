import {
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  addDays,
} from "date-fns";
import type { Invoice, Payment, Currency, LineItem, Client } from "../types";
export const round = (n: number) =>
  Math.round((n + Number.EPSILON) * 100) / 100;
/** Line value after the per-line discount, before invoice discount and tax. */
export const lineNet = (i: Pick<LineItem, "quantity" | "rate" | "discount">) =>
  i.quantity * i.rate * (1 - Math.min(100, Math.max(0, i.discount ?? 0)) / 100);
export function totals(
  items: LineItem[],
  discountType: "fixed" | "percent",
  discount: number,
) {
  const subtotal = round(items.reduce((s, i) => s + round(lineNet(i)), 0));
  const reduction = round(
    Math.min(
      subtotal,
      Math.max(
        0,
        discountType === "percent" ? (subtotal * discount) / 100 : discount,
      ),
    ),
  );
  const tax = round(
    itemTaxes(items, subtotal, reduction).reduce((s, t) => s + t, 0),
  );
  return {
    subtotal,
    discount: reduction,
    tax,
    total: round(subtotal - reduction + tax),
  };
}
/** Tax per line, after the invoice discount is spread proportionally. */
function itemTaxes(items: LineItem[], subtotal: number, reduction: number) {
  const ratio = subtotal ? (subtotal - reduction) / subtotal : 0;
  return items.map((i) => round((lineNet(i) * ratio * i.tax) / 100));
}
type Priced = Pick<Invoice, "items" | "discountType" | "discount"> &
  Partial<Pick<Invoice, "charges" | "roundOff" | "gstSplit">>;
/**
 * Full invoice maths: item and invoice discounts, tax, extra charges and
 * optional rounding to a whole number. Must match public.invoice_total in
 * supabase/migrations/002_invoice_features.sql.
 */
export function summary(i: Priced) {
  const base = totals(i.items, i.discountType, i.discount);
  const charges = round(
    (i.charges ?? []).reduce((s, c) => s + Math.max(0, round(c.amount)), 0),
  );
  const before = round(base.total + charges);
  const total = i.roundOff ? Math.round(before) : before;
  return { ...base, charges, roundOff: round(total - before), total };
}
/** Tax grouped by rate, shown as CGST/SGST, IGST or a plain tax line. */
export function taxBreakdown(i: Priced, taxName = "Tax") {
  const base = totals(i.items, i.discountType, i.discount);
  const taxes = itemTaxes(i.items, base.subtotal, base.discount);
  const byRate = new Map<number, number>();
  i.items.forEach((item, index) => {
    if (item.tax > 0)
      byRate.set(item.tax, round((byRate.get(item.tax) ?? 0) + taxes[index]));
  });
  const rows: { label: string; amount: number }[] = [];
  for (const [rate, amount] of [...byRate].sort((a, b) => a[0] - b[0])) {
    if (i.gstSplit === "intra") {
      const half = round(amount / 2);
      rows.push(
        { label: `CGST ${rate / 2}%`, amount: half },
        { label: `SGST ${rate / 2}%`, amount: round(amount - half) },
      );
    } else if (i.gstSplit === "inter")
      rows.push({ label: `IGST ${rate}%`, amount });
    else rows.push({ label: `${taxName} ${rate}%`, amount });
  }
  return rows;
}
export const invoiceTotal = (i: Invoice) => summary(i).total;
export const paid = (i: Invoice, payments: Payment[]) =>
  round(
    payments
      .filter((p) => p.invoiceId === i.id)
      .reduce((s, p) => s + p.amount, 0),
  );
export const balance = (i: Invoice, payments: Payment[]) =>
  Math.max(0, round(invoiceTotal(i) - paid(i, payments)));
export const daysLate = (i: Invoice, today = new Date()) =>
  Math.max(0, differenceInCalendarDays(today, parseISO(i.dueDate)));
export function status(
  i: Invoice,
  payments: Payment[],
  today = new Date(),
): Invoice["status"] {
  if (i.status === "Cancelled" || i.status === "Draft") return i.status;
  if (balance(i, payments) <= 0) return "Paid";
  if (daysLate(i, today) > 0) return "Overdue";
  if (paid(i, payments) > 0) return "Partially Paid";
  return i.status === "Viewed" ? "Viewed" : "Sent";
}
export const collectible = (i: Invoice) =>
  !["Draft", "Cancelled"].includes(i.status);
export function money(n: number, currency: Currency = "INR", compact = false) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
    notation: compact ? "compact" : "standard",
  }).format(n);
}
export const date = (s: string, pattern = "dd MMM yyyy") =>
  isValid(parseISO(s)) ? format(parseISO(s), pattern) : "Invalid date";
export const todayISO = () => format(new Date(), "yyyy-MM-dd");
export const offsetDate = (days: number) =>
  format(addDays(new Date(), days), "yyyy-MM-dd");
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });
export function recoveryBucket(i: Invoice, today = new Date()) {
  const d = differenceInCalendarDays(today, parseISO(i.dueDate));
  return d < -3
    ? null
    : d < 0
      ? "Due soon"
      : d === 0
        ? "Due today"
        : d <= 7
          ? "Recently overdue"
          : d <= 30
            ? "High priority"
            : "Critical";
}
export const reminderDate = (dueDate: string, days: number) =>
  format(addDays(parseISO(dueDate), days), "yyyy-MM-dd");
export function renderTemplate(
  template: string,
  values: Record<string, string>,
) {
  return template.replace(
    /\{\{(\w+)\}\}/g,
    (match, key: string) => values[key] ?? match,
  );
}
export function averagePaymentTime(invoices: Invoice[], payments: Payment[]) {
  const days = invoices
    .filter((i) => collectible(i) && balance(i, payments) === 0)
    .flatMap((i) => {
      const last = payments
        .filter((p) => p.invoiceId === i.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      return last
        ? [
            Math.max(
              0,
              differenceInCalendarDays(
                parseISO(last.date),
                parseISO(i.issueDate),
              ),
            ),
          ]
        : [];
    });
  return days.length
    ? Math.round(days.reduce((sum, day) => sum + day, 0) / days.length)
    : 0;
}
export function clientMetrics(
  client: Client,
  invoices: Invoice[],
  payments: Payment[],
) {
  const list = invoices.filter(
    (i) => i.clientId === client.id && collectible(i),
  );
  const billed = round(list.reduce((s, i) => s + invoiceTotal(i), 0));
  const received = round(list.reduce((s, i) => s + paid(i, payments), 0));
  const overdue = round(
    list
      .filter((i) => daysLate(i) > 0)
      .reduce((s, i) => s + balance(i, payments), 0),
  );
  const settled = list.filter((i) => balance(i, payments) === 0);
  const delays = settled.map((i) => {
    const last = payments
      .filter((p) => p.invoiceId === i.id)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    return last
      ? Math.max(
          0,
          differenceInCalendarDays(parseISO(last.date), parseISO(i.dueDate)),
        )
      : 0;
  });
  const delay = delays.length
    ? Math.round(delays.reduce((s, d) => s + d, 0) / delays.length)
    : 0;
  const averageDays = averagePaymentTime(list, payments);
  const frequency = list.length
    ? list.filter((i) => balance(i, payments) > 0 && daysLate(i) > 0).length /
      list.length
    : 0;
  const risk =
    delay > 30 || (frequency > 0.5 && overdue > 0)
      ? "High Risk"
      : delay > 7 || frequency > 0.25
        ? "Slow Payer"
        : delay > 0 || overdue > 0
          ? "Good"
          : "Excellent";
  return {
    billed,
    received,
    outstanding: round(billed - received),
    overdue,
    averageDays,
    count: list.length,
    risk,
  };
}
