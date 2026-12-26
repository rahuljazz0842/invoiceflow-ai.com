const AsyncStorage = { getItem: (key: string) => localStorage.getItem(key), setItem: (key: string, value: string) => localStorage.setItem(key, value) };
import {
  subscriptionsEnabled,
  subscriptionStatus,
  SubscriptionRequiredError,
} from "./subscriptions";
import { mockMode } from "../constants/brand";
import { requireSupabase } from "../lib/supabase";
import { firebaseAuth, firebaseEnabled } from "../lib/firebase";
import {
  WorkspaceAccessError,
  workspaceAccessError,
} from "../lib/workspaceAccess";
import { withTimeout } from "../lib/timeout";
import { readCursorRows } from "../lib/pagination";
import { demoData, emptyData, createTemplates } from "./demo";
import type { Data, Invoice, Payment, Business } from "../types";
import { balance, collectible, uid, todayISO } from "../utils/finance";
const storageKey = "invoiceflow-demo-v1";
const tables = {
  clients: "clients",
  invoices: "invoices",
  payments: "payments",
  expenses: "expenses",
  templates: "reminder_templates",
  rules: "reminder_rules",
  reminders: "reminders",
  notifications: "notifications",
  activities: "activities",
} as const;
export async function loadData(): Promise<Data> {
  if (mockMode) {
    const stored = await AsyncStorage.getItem(storageKey);
    if (stored) return JSON.parse(stored) as Data;
    const data = demoData();
    await AsyncStorage.setItem(storageKey, JSON.stringify(data));
    return data;
  }
  const db = requireSupabase();
  if (firebaseEnabled) {
    await withTimeout(firebaseAuth.authStateReady(), 10_000);
    const user = firebaseAuth.currentUser;
    if (!user?.emailVerified)
      throw new WorkspaceAccessError(
        "Please sign out and sign in with your verified Firebase account. Reference: ACCOUNT-VERIFICATION.",
      );
    // Refresh custom claims granted after the last sign-in by the administrator.
    let token = await withTimeout(user.getIdTokenResult(true), 10_000);
    if (token.claims.role !== "authenticated") {
      const provisioned = await withTimeout(
        db.functions.invoke("provision-account", {
          headers: { Authorization: `Bearer ${token.token}` },
        }),
        12_000,
      );
      if (provisioned.error || provisioned.data?.success !== true)
        throw new WorkspaceAccessError(
          "We couldn’t finish setting up your account. Please try again shortly or contact support. Reference: ACCOUNT-SETUP.",
          { uid: user.uid, email: user.email },
        );
      token = await withTimeout(user.getIdTokenResult(true), 10_000);
      if (token.claims.role !== "authenticated")
        throw new WorkspaceAccessError(
          "Your account setup is still updating. Please try again shortly. Reference: ACCOUNT-SETUP.",
          { uid: user.uid, email: user.email },
        );
    }
    const identity = await db.rpc("register_firebase_identity");
    if (identity.error) {
      console.warn("Workspace access failed", {
        code: identity.error.code,
        message: identity.error.message,
      });
      throw workspaceAccessError(identity.error);
    }
  }
  const access = await subscriptionStatus();
  if ((subscriptionsEnabled || access.billingEnabled) && !access.active)
    throw new SubscriptionRequiredError("Your trial has ended.");
  const { data: businesses, error } = await db
    .from("businesses")
    .select("id,payload")
    .order("created_at")
    .limit(1);
  if (error) throw error;
  if (!businesses?.length) return emptyData();
  const business = businesses[0].payload as Business;
  const data = { ...emptyData(), business };
  let estimatedMemory = 0;
  await Promise.all(
    Object.entries(tables).map(async ([key, table]) => {
      const rows = await readCursorRows<{ id: string; payload: unknown }>(
        async (after) => {
          let query = db
            .from(table)
            .select("id,payload")
            .eq("business_id", business.id)
            .order("id")
            .limit(100);
          if (after) query = query.gt("id", after);
          const result = await query;
          if (result.error) throw result.error;
          return result.data;
        },
        100,
        50000,
        (page) => {
          estimatedMemory += JSON.stringify(page).length * 3;
          if (estimatedMemory > 32 * 1024 * 1024)
            throw Error(
              "This workspace is too large to load on this device. Contact support for help.",
            );
        },
      );
      Object.assign(data, { [key]: rows.map((row) => row.payload) });
    }),
  );
  const finalAccess = await subscriptionStatus();
  if (
    (subscriptionsEnabled || finalAccess.billingEnabled) &&
    !finalAccess.active
  )
    throw new SubscriptionRequiredError(
      "An active trial or subscription is required.",
    );
  return data;
}
async function persistDemo(data: Data) {
  await AsyncStorage.setItem(storageKey, JSON.stringify(data));
  return data;
}
export async function saveBusiness(business: Business): Promise<void> {
  if (mockMode) {
    const data = await loadData();
    const first = !data.business;
    data.business = business;
    if (first) {
      data.templates = createTemplates(business.id);
      data.rules = [-3, 0, 3, 7, 15, 30].map((days) => ({
        id: uid(),
        businessId: business.id,
        days,
        enabled: true,
      }));
    }
    await persistDemo(data);
    return;
  }
  const db = requireSupabase();
  let ownerId: string;
  if (firebaseEnabled) {
    const result = await db.rpc("register_firebase_identity");
    if (result.error) throw result.error;
    ownerId = result.data as string;
  } else {
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) throw new Error("Please sign in again.");
    ownerId = user.id;
  }
  const { error } = await db
    .from("businesses")
    .upsert({ id: business.id, owner_id: ownerId, payload: business });
  if (error) throw error;
  const { data: existing, error: templateError } = await db
    .from("reminder_templates")
    .select("id")
    .eq("business_id", business.id)
    .limit(1);
  if (templateError) throw templateError;
  if (!existing.length) {
    for (const t of createTemplates(business.id))
      await saveEntity("templates", t);
    for (const days of [-3, 0, 3, 7, 15, 30])
      await saveEntity("rules", {
        id: uid(),
        businessId: business.id,
        days,
        enabled: true,
      });
  }
}
type EntityKey = Exclude<keyof Data, "business" | "invoices" | "payments">;
export async function saveEntity<K extends EntityKey>(
  key: K,
  entity: Data[K][number],
): Promise<void> {
  if (mockMode) {
    const data = await loadData();
    const rows = data[key] as { id: string }[];
    const idx = rows.findIndex((r) => r.id === entity.id);
    if (idx < 0) rows.unshift(entity);
    else rows[idx] = entity;
    await persistDemo(data);
    return;
  }
  const row = entity as { id: string; businessId: string; invoiceId?: string };
  const { error } = await requireSupabase()
    .from(tables[key])
    .upsert({
      id: row.id,
      business_id: row.businessId,
      payload: entity,
      ...(row.invoiceId ? { invoice_id: row.invoiceId } : {}),
    });
  if (error) throw error;
}
export async function deleteEntity(key: EntityKey, id: string): Promise<void> {
  if (mockMode) {
    const data = await loadData();
    Object.assign(data, {
      [key]: (data[key] as { id: string }[]).filter((r) => r.id !== id),
    });
    await persistDemo(data);
    return;
  }
  const { error } = await requireSupabase()
    .from(tables[key])
    .delete()
    .eq("id", id);
  if (error) throw error;
}
export async function saveInvoice(invoice: Invoice): Promise<void> {
  if (mockMode) {
    const data = await loadData();
    const old = data.invoices.find((i) => i.id === invoice.id);
    if (
      data.invoices.some(
        (i) => i.id !== invoice.id && i.number === invoice.number,
      )
    )
      throw new Error("This invoice number is already in use.");
    if (old && data.payments.some((p) => p.invoiceId === old.id))
      throw new Error(
        "Invoices with payments cannot be edited. Duplicate the invoice instead.",
      );
    data.invoices = [
      invoice,
      ...data.invoices.filter((i) => i.id !== invoice.id),
    ];
    if (!old && data.business) data.business.nextNumber += 1;
    data.activities.unshift({
      id: uid(),
      businessId: invoice.businessId,
      invoiceId: invoice.id,
      title: old ? "Invoice updated" : "Invoice created",
      date: todayISO(),
    });
    await persistDemo(data);
    return;
  }
  const { error } = await requireSupabase().rpc("save_invoice", {
    document: invoice,
  });
  if (error) throw error;
}
export async function removeInvoice(id: string): Promise<void> {
  if (mockMode) {
    const data = await loadData();
    if (data.payments.some((p) => p.invoiceId === id))
      throw new Error("Invoices with recorded payments cannot be deleted.");
    data.invoices = data.invoices.filter((i) => i.id !== id);
    data.reminders = data.reminders.filter((r) => r.invoiceId !== id);
    data.activities = data.activities.filter((a) => a.invoiceId !== id);
    await persistDemo(data);
    return;
  }
  const { error } = await requireSupabase()
    .from("invoices")
    .delete()
    .eq("id", id);
  if (error) throw error;
}
export async function recordPayment(payment: Payment): Promise<void> {
  if (mockMode) {
    const data = await loadData();
    const invoice = data.invoices.find((i) => i.id === payment.invoiceId);
    if (
      !invoice ||
      !collectible(invoice) ||
      payment.amount <= 0 ||
      payment.amount > balance(invoice, data.payments)
    )
      throw new Error("Enter an amount within the remaining invoice balance.");
    data.payments.unshift(payment);
    data.activities.unshift({
      id: uid(),
      businessId: payment.businessId,
      invoiceId: payment.invoiceId,
      title: "Payment recorded",
      date: payment.date,
    });
    data.notifications.unshift({
      id: uid(),
      businessId: payment.businessId,
      title: "Payment recorded",
      description: `Payment received for ${invoice.number}.`,
      date: payment.date,
      read: false,
    });
    await persistDemo(data);
    return;
  }
  const { error } = await requireSupabase().rpc("record_payment", {
    document: payment,
  });
  if (error) throw error;
}
export async function resetDemo() {
  if (!mockMode) throw new Error("Demo mode is disabled.");
  await persistDemo(demoData());
}

