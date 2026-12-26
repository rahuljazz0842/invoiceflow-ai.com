import { endOfMonth, format, startOfMonth, startOfYear, subMonths } from "date-fns";
import { chartBuckets } from "./utils/analytics";
import { averagePaymentTime, balance, collectible, daysLate, invoiceTotal, paid, status, todayISO } from "./utils/finance";

const sum = (rows, value) => rows.reduce((total, row) => total + value(row), 0);
export function overview(data, period, dashboard, from, to) {
  const now = new Date();
  const current = todayISO();
  const month = format(startOfMonth(now), "yyyy-MM-dd");
  const trend = chartBuckets(dashboard ? period : "6 months", now);
  const periods = {
    "This month": [month, current],
    "Last month": [format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd"), format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd")],
    "3 months": [format(startOfMonth(subMonths(now, 2)), "yyyy-MM-dd"), current],
    "6 months": [format(startOfMonth(subMonths(now, 5)), "yyyy-MM-dd"), current],
    Year: [format(startOfYear(now), "yyyy-MM-dd"), current],
    Custom: [from, to],
  };
  const [start, end] = dashboard ? [month, current] : periods[period];
  const within = date => date >= start && date <= end;
  const matching = data.invoices.filter(i => i.currency === data.business.currency);
  const invoices = matching.filter(collectible);
  const periodInvoices = invoices.filter(i => within(i.issueDate));
  const ids = new Set((dashboard ? matching : invoices).map(i => i.id));
  const payments = data.payments.filter(p => ids.has(p.invoiceId));
  const revenue = sum(payments.filter(p => dashboard ? p.date >= month : within(p.date)), p => p.amount);
  const expenses = sum(data.expenses.filter(e => within(e.date)), e => e.amount);
  const relevant = dashboard ? invoices : periodInvoices;
  const outstanding = sum(relevant, i => balance(i, data.payments));
  const overdue = relevant.filter(i => dashboard ? daysLate(i) > 0 && balance(i, data.payments) > 0 : status(i, data.payments) === "Overdue");
  const overdueAmount = sum(overdue, i => balance(i, data.payments));
  const received = sum(relevant, i => paid(i, data.payments));
  const invoiceById = new Map(invoices.map(invoice => [invoice.id, invoice]));
  const receiptsByClient = new Map();
  for (const payment of payments.filter(payment => within(payment.date))) {
    const clientId = invoiceById.get(payment.invoiceId)?.clientId;
    if (clientId) receiptsByClient.set(clientId, (receiptsByClient.get(clientId) || 0) + payment.amount);
  }
  const paymentHistory = new Map();
  if (dashboard) {
    for (const payment of payments) {
      const history = paymentHistory.get(payment.invoiceId) || [];
      history.push(payment);
      paymentHistory.set(payment.invoiceId, history);
    }
  }
  const snapshot = date => {
    let outstanding = 0, overdueAmount = 0, received = 0;
    for (const invoice of invoices) {
      if (invoice.issueDate > date) continue;
      const history = (paymentHistory.get(invoice.id) || []).filter(payment => payment.date <= date);
      const remaining = balance(invoice, history);
      outstanding += remaining;
      if (invoice.dueDate < date) overdueAmount += remaining;
      received += paid(invoice, history);
    }
    return { outstanding, overdueAmount, rate: received + outstanding ? 100 * received / (received + outstanding) : 0 };
  };
  return {
    revenue, expenses, outstanding, overdue, overdueAmount,
    average: periodInvoices.length ? sum(periodInvoices, invoiceTotal) / periodInvoices.length : 0,
    rate: received + outstanding ? Math.round(100 * received / (received + outstanding)) : 0,
    averagePaymentDays: averagePaymentTime(invoices, data.payments),
    breakdown: ["Paid", "Sent", "Viewed", "Partially Paid", "Overdue"].map(value => ({
      value, count: periodInvoices.filter(invoice => status(invoice, data.payments) === value).length,
    })),
    topClients: data.clients.map(client => ({ client, received: receiptsByClient.get(client.id) || 0 }))
      .filter(row => row.received > 0).sort((left, right) => right.received - left.received),
    points: trend.map(bucket => ({
      label: bucket.label,
      ...(dashboard ? snapshot(bucket.end < current ? bucket.end : current) : {}),
      revenue: sum(payments.filter(p => p.date >= bucket.start && p.date <= bucket.end), p => p.amount),
      expenses: sum(data.expenses.filter(e => e.date >= bucket.start && e.date <= bucket.end), e => e.amount),
      invoices: invoices.filter(i => i.issueDate >= bucket.start && i.issueDate <= bucket.end).length,
    })),
  };
}
