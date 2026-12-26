// Sample ("dummy") records for trying out the workspace.
// Everything created here is tagged so it can be found and removed again:
//   clients and expenses: notes/description contain SAMPLE_TAG
//   invoices: po === "SAMPLE" and numbers start with "SMP-"
//   payments: reference starts with "SAMPLE-"
//   notifications: title starts with SAMPLE_TAG
import { demoData } from "./services/demo";
import { deleteEntity, recordPayment, removeInvoice, saveEntity, saveInvoice } from "./services/repository";
import { requireSupabase } from "./lib/supabase";

export const SAMPLE_TAG = "[Sample data]";
const isSampleInvoice = invoice => invoice.po === "SAMPLE";

export function hasSampleData(data) {
  return Boolean(data?.invoices.some(isSampleInvoice) || data?.clients.some(c => c.notes?.includes(SAMPLE_TAG)));
}

export async function loadSampleData(business) {
  const demo = demoData();
  const businessId = business.id;
  const clients = demo.clients.map(c => ({ ...c, businessId, notes: SAMPLE_TAG }));
  for (const client of clients) await saveEntity("clients", client);

  const invoices = demo.invoices.map((invoice, index) => ({
    ...invoice, businessId, currency: business.currency, po: "SAMPLE",
    number: "SMP-" + (1001 + index), notes: SAMPLE_TAG,
  }));
  for (const invoice of invoices) await saveInvoice(invoice);

  for (const [index, payment] of demo.payments.entries())
    await recordPayment({ ...payment, businessId, reference: "SAMPLE-" + (8401 + index) });

  for (const expense of demo.expenses) await saveEntity("expenses", { ...expense, businessId, description: SAMPLE_TAG });

  for (const note of demo.notifications)
    await saveEntity("notifications", { ...note, businessId, title: SAMPLE_TAG + " " + note.title });
}

export async function removeSampleData(data) {
  const invoices = data.invoices.filter(isSampleInvoice);
  const invoiceIds = new Set(invoices.map(i => i.id));
  const db = requireSupabase();
  for (const payment of data.payments.filter(p => invoiceIds.has(p.invoiceId) || p.reference?.startsWith("SAMPLE-"))) {
    const { error } = await db.from("payments").delete().eq("id", payment.id);
    if (error) throw error;
  }
  for (const invoice of invoices) await removeInvoice(invoice.id);
  for (const expense of data.expenses.filter(e => e.description?.includes(SAMPLE_TAG))) await deleteEntity("expenses", expense.id);
  for (const note of data.notifications.filter(n => n.title?.startsWith(SAMPLE_TAG))) await deleteEntity("notifications", note.id);
  for (const client of data.clients.filter(c => c.notes?.includes(SAMPLE_TAG))) await deleteEntity("clients", client.id);
}
