import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, signOut, updatePassword } from "@firebase/auth";
import { Button } from "../components/ui/button";
import { Card, Field, Table } from "../components/ui/workspace";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { links } from "../links";
import { legalSections } from "./constants/legal";
import { privacySections } from "./constants/privacy";

import { firebaseAuth } from "./lib/firebase";
import { requireSupabase } from "./lib/supabase";
import { saveEntity } from "./services/repository";
import { subscriptionStatus } from "./services/subscriptions";
import { subscriptionSummary } from "./utils/subscription";
import { exportCsv } from "./exportCsv";
import { balance, date, invoiceTotal, money, paid, status } from "./utils/finance";

const googleOnly = user => user.providerData.some(p => p.providerId === "google.com") && !user.providerData.some(p => p.providerId === "password");

export function Search({ data, go, open }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const match = (...values) => Boolean(q) && values.some(value => String(value ?? "").toLowerCase().includes(q));
  const invoices = new Map(data.invoices.map(i => [i.id, i]));
  const clients = new Map(data.clients.map(c => [c.id, c]));
  const results = [
    ["Invoices", data.invoices.filter(i => match(i.number, i.subject, clients.get(i.clientId)?.company, invoiceTotal(i))).map(i => [i.id, i.number, money(invoiceTotal(i), i.currency), () => go("invoices/" + i.id)])],
    ["Clients", data.clients.filter(c => match(c.name, c.company, c.email)).map(c => [c.id, c.company || c.name, c.email, () => go("clients/" + c.id)])],
    ["Payments", data.payments.filter(p => match(p.amount, p.reference, invoices.get(p.invoiceId)?.number)).map(p => [p.id, p.reference || invoices.get(p.invoiceId)?.number || "Payment", money(p.amount, invoices.get(p.invoiceId)?.currency || data.business.currency), () => go("invoices/" + p.invoiceId)])],
    ["Expenses", data.expenses.filter(e => match(e.title, e.vendor, e.amount)).map(e => [e.id, e.title, money(e.amount, data.business.currency), () => open("expense", e)])],
  ];
  return <div className="workspace-stack"><Card><Field label="Search invoices, clients, payments and expenses" type="search" value={query} onChange={event => setQuery(event.target.value)} />
    {!results.some(([, rows]) => rows.length) && <p className="empty-state">{q ? "No matches found." : "Enter a name, invoice number, reference or amount."}</p>}</Card>
    {results.filter(([, rows]) => rows.length).map(([title, rows]) => <Card key={title}><h2>{title}</h2><Table headers={["Record", "Details"]} rows={rows.map(([id, label, detail, action]) => [id, <button className="text-action" onClick={action}>{label}</button>, detail])} /></Card>)}
  </div>;
}

export function Notifications({ data, act, busy }) {
  const unread = data.notifications.filter(n => !n.read);
  const notices = [...data.notifications].sort((a, b) => b.date.localeCompare(a.date));
  return <Card><div className="split-heading"><h2>Recent activity</h2><Button variant="outline" disabled={busy || !unread.length} onClick={() => act(async () => {
    for (const notice of unread) await saveEntity("notifications", { ...notice, read: true });
  }, "Notifications marked as read.")}>Mark all read</Button></div>
  <Table headers={["Notification", "Date", "Status"]} empty="You're all caught up." rows={notices.map(n => [n.id, <><strong>{n.title}</strong><p className="muted">{n.description}</p></>, date(n.date),
    <Button disabled={busy} variant="outline" onClick={() => act(() => saveEntity("notifications", { ...n, read: !n.read }), "Notification updated.")}>{n.read ? "Mark unread" : "Mark read"}</Button>])} /></Card>;
}

export function Announcements({ onMessagesChange }) {
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true);
    setError("");
    try {
      const { data, error } = await requireSupabase().rpc("my_admin_messages");
      if (error) throw error;
      const next = [];
      let failed = false;
      for (const message of data || []) {
        if (message.read_at) { next.push(message); continue; }
        const { error } = await requireSupabase().rpc("read_admin_message", { message_id: message.id });
        failed ||= Boolean(error);
        next.push(error ? message : { ...message, read_at: new Date().toISOString() });
      }
      setMessages(next);
      onMessagesChange(next);
      if (failed) setError("Some announcements could not be marked as read. Refresh messages to retry.");
    } catch {
      setError("Announcements could not be updated. Try again.");
    } finally { setBusy(false); }
  }
  useEffect(() => { void run(); }, []);
  return <div className="workspace-stack"><Card><div className="split-heading"><h2>Updates from InvoiceFlow</h2><Button variant="outline" disabled={busy} onClick={() => run()}>Refresh messages</Button></div>
    {busy && <p className="loading-indicator" role="status">Loading announcements…</p>}{error && <p role="alert" className="alert">{error}</p>}
    {!busy && !error && !messages.length && <p className="empty-state">No announcements yet.</p>}</Card>
    {messages.map(message => <Card key={message.id}><h2>{message.title}</h2><p className="whitespace-pre-wrap">{message.body}</p><p className="muted mt-2">{new Date(message.created_at).toLocaleString()} · {message.read_at ? "Read" : "Unread"}</p></Card>)}
  </div>;
}

async function billingRequest(functionName, body) {
  const { data, error } = await requireSupabase().functions.invoke(functionName, { body });
  const details = error?.context instanceof Response ? await error.context.json().catch(() => null) : data;
  if (error || details?.error) throw new Error(details?.error || "Billing is unavailable. Try again shortly.");
  return data;
}

let checkoutScript;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutScript) checkoutScript = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () => {
      checkoutScript = undefined;
      script.remove();
      reject(new Error("Could not load secure checkout."));
    };
    document.head.append(script);
  });
  return checkoutScript;
}

function checkoutPayment(order, onReady) {
  let removeListener;
  return new Promise((resolve, reject) => {
    const payment = new window.Razorpay({
      key: order.key, name: "InvoiceFlow", description: order.name,
      ...(order.mode === "recurring" ? { subscription_id: order.providerId } :
        { order_id: order.providerId, amount: order.amount, currency: order.currency }),
      handler: resolve, modal: { ondismiss: () => resolve(null) },
    });
    payment.on("payment.failed", () => reject(new Error("Payment failed. Check your membership status before trying again.")));
    const frameLoaded = event => {
      if (event.target instanceof HTMLIFrameElement && event.target.closest(".razorpay-container")) onReady();
    };
    document.addEventListener("load", frameLoaded, true);
    removeListener = () => document.removeEventListener("load", frameLoaded, true);
    payment.open();
  }).finally(() => removeListener?.());
}

export function Membership({ onAccessChange }) {
  const [state, setState] = useState({ busy: true });
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [message, setMessage] = useState("");
  const billing = body => billingRequest("razorpay-billing", body);
  async function load() {
    const status = await subscriptionStatus();
    const catalog = await billing({ action: "catalog" }).catch(() => null);
    setState({ status, catalog, busy: false });
    return status;
  }
  async function run(action) {
    setState(current => ({ ...current, busy: true, error: "" }));
    setMessage("");
    try { await action(); }
    catch (error) {
      setState(current => ({ ...current, busy: false, error: error.message || "Billing could not be updated." }));
    }
  }
  useEffect(() => { void run(load); }, []);
  const { status, catalog, busy, error } = state;
  const pending = Boolean(status?.hasRecurring && !status.paidActive && !status.cancelPending && !status.adminBlocked && status.provider !== "gumroad");
  const timerKey = "invoiceflow-payment-deadline-" + firebaseAuth?.currentUser?.uid;
  const [retryReady, setRetryReady] = useState(false);
  useEffect(() => {
    if (!status) return;
    if (!pending) {
      localStorage.removeItem(timerKey);
      setRetryReady(false);
      return;
    }
    const deadline = Number(localStorage.getItem(timerKey)) || Date.now() + 300000;
    localStorage.setItem(timerKey, String(deadline));
    if (Date.now() >= deadline) {
      setRetryReady(true);
      return;
    }
    if (busy) return;
    let stopped = false;
    let timer;
    async function check() {
      try {
        await billingRequest("razorpay-billing", { action: "refresh" });
        const latest = await subscriptionStatus();
        if (stopped) return;
        setState(current => ({ ...current, status: latest }));
        if (latest.paidActive) {
          await onAccessChange?.();
          return;
        }
      } catch {
        if (!stopped) setMessage("Payment status is temporarily unavailable.");
      }
      if (!stopped) schedule();
    }
    function schedule() {
      const remaining = deadline - Date.now();
      if (remaining <= 0) setRetryReady(true);
      else timer = setTimeout(check, Math.min(30000, remaining));
    }
    schedule();
    return () => { stopped = true; clearTimeout(timer); };
  }, [Boolean(status), pending, busy, timerKey]);
  const summary = status && subscriptionSummary(status);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const currency = ["Asia/Kolkata", "Asia/Calcutta"].includes(timeZone) ? "INR" : "USD";
  const plans = catalog?.ready && status && !status.adminBlocked && !status.paidActive && (!status.hasRecurring || (pending && retryReady))
    ? (catalog.plans || []).filter(plan => plan.currency === currency)
    : [];
  return <div className="workspace-stack">
    {checkoutLoading && createPortal(<div className="checkout-loading"><strong className="loading-indicator" role="status">Opening secure checkout…</strong></div>, document.body)}
    <Card><h2>{summary?.title || "Membership status"}</h2>
      {summary?.detail && <p className="muted mt-2">{summary.detail}</p>}
      {pending && <p className="payment-wait-note" role="note">{retryReady ? "The 5-minute check has ended. If you still need to pay, select your plan and choose Pay again." : "We check your payment for up to 5 minutes. If it is still pending after that, you can try paying again."}</p>}
      {busy && <p className="loading-indicator" role="status">Checking membership…</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      {message && <p role="status" className="mt-2">{message}</p>}
      <div className="actions mt-4">
        <Button variant="outline" disabled={busy} onClick={() => run(async () => {
          if (status?.gumroadLinked) await billingRequest("gumroad-membership", { action: "refresh", force: true });
          else if (catalog?.ready) await billing({ action: "refresh" });
          await load();
          await onAccessChange?.();
        })}>Refresh access</Button>
        {status?.hasRecurring && status.provider !== "gumroad" && <Button variant="outline" disabled={busy} onClick={() => setConfirmation(true)}>Cancel renewal</Button>}
        <Button variant="outline" asChild><a href={links.support}>Contact support</a></Button>
      </div>
    </Card>
    {plans.length > 0 && <Card><h2>Choose a plan</h2>
      {catalog.environment === "test" && <p className="muted mt-2">Razorpay test mode</p>}
      <div className="stat-grid mt-4">{plans.map(plan => <Card className="stat" key={plan.id}>
        <h3>{plan.name}</h3>
        <p><strong>{money(plan.amount / 100, plan.currency)}</strong></p>
        <p>{plan.mode === "recurring" ? "Renews every " : "Access for "}{plan.months === 1 ? "month" : plan.months + " months"}</p>
        <Button className="mt-4" disabled={busy} onClick={() => run(async () => {
          setCheckoutLoading(true);
          let result, order;
          try {
            await loadCheckout();
            order = await billing({ action: "create", planId: plan.id });
            if (order.alreadyPaid) {
              await load();
              await onAccessChange?.();
              return;
            }
            localStorage.setItem(timerKey, String(Date.now() + 300000));
            setRetryReady(false);
            result = await checkoutPayment(order, () => setCheckoutLoading(false));
          } finally {
            setCheckoutLoading(false);
          }
          if (!result) {
            await load();
            setMessage("Checkout closed. Refresh access to check the latest status.");
            return;
          }
          await billing({ action: "verify", checkoutId: order.checkoutId, paymentId: result.razorpay_payment_id, signature: result.razorpay_signature });
          const latest = await load();
          await onAccessChange?.();
          setMessage(latest.paidActive ? "Paid access is active." : "Payment submitted. Refresh access after Razorpay confirms it.");
        })}>{pending && retryReady ? "Pay again" : "Continue to checkout"}</Button>
      </Card>)}</div>
    </Card>}
    {confirmation && <Card><h2>Cancel automatic renewal?</h2><div className="actions mt-4">
      <Button variant="outline" disabled={busy} onClick={() => setConfirmation(false)}>Keep subscription</Button>
      <Button disabled={busy} onClick={() => run(async () => {
        await billing({ action: "cancel" });
        setConfirmation(false);
        const latest = await load();
        await onAccessChange?.();
        setMessage(latest.renews === false || !latest.hasRecurring ? "Automatic renewal is off." : "Cancellation requested. Refresh access to check its status.");
      })}>Confirm cancellation</Button>
    </div></Card>}
  </div>;
}

export function Help({ page, go }) {
  const entries = page === "terms" ? legalSections : page === "privacy" ? privacySections : [
    { title: "How do I create an invoice?", text: "Add your business and client details, then open New invoice. Enter line items and issue the invoice or save it as a draft." },
    { title: "How do I record a payment?", text: "Open an issued invoice and choose Record payment. You can record the full balance or a partial payment." },
    { title: "How do I track expenses?", text: "Open Expenses and choose Add expense. Enter the amount, date, category and payment method, and attach the receipt if you have one." },
    { title: "How do I contact support?", text: "Email InvoiceFlow support with a description of the issue and your app or browser version." },
  ];
  return <Card><Accordion type="multiple">{entries.map(({ title, text }) => <AccordionItem value={title} key={title}><AccordionTrigger>{title}</AccordionTrigger><AccordionContent>{text}</AccordionContent></AccordionItem>)}</Accordion>
    <div className="actions mt-4">
      {page === "help" && <><Button variant="outline" onClick={() => go("privacy")}>Privacy policy</Button><Button variant="outline" onClick={() => go("terms")}>Terms and conditions</Button><Button variant="outline" onClick={() => go("delete-account")}>Delete account</Button></>}
    </div>
  </Card>;
}

export function ContactSupport({ user }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  async function send(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setNotice(null);
    try {
      const { data, error } = await requireSupabase().functions.invoke("send-support", {
        body: { subject: fields.get("subject"), message: fields.get("message") },
      });
      if (error || !data?.success) {
        const detail = error?.context instanceof Response ? await error.context.json().catch(() => null) : null;
        throw new Error(detail?.error || "Your message could not be sent. Please try again.");
      }
      form.reset();
      setNotice({ text: "Message sent to InvoiceFlow support." });
    } catch (error) {
      setNotice({ error: true, text: error.message || "Your message could not be sent." });
    } finally {
      setBusy(false);
    }
  }

  return <Card>
    <p className="muted">Support will reply to <strong>{user.email}</strong>.</p>
    <form className="auth-form" onSubmit={send}>
      <Field label="Subject" name="subject" required maxLength={120} disabled={busy} />
      <Field label="Message" name="message" multiline required maxLength={1500} disabled={busy} />
      {notice && <p role={notice.error ? "alert" : "status"} className={notice.error ? "alert" : "success"}>{notice.text}</p>}
      <div><Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send"}</Button></div>
    </form>
  </Card>;
}

export function Exports({ data }) {
  function save(kind) {
    const records = {
      invoices: () => data.invoices.map(i => ({ number: i.number, issueDate: i.issueDate, dueDate: i.dueDate, currency: i.currency, status: status(i, data.payments), total: invoiceTotal(i), paid: paid(i, data.payments), balance: balance(i, data.payments) })),
      clients: () => data.clients.map(({ name, company, email, phone, address, country, taxNumber, notes }) => ({ name, company, email, phone, address, country, taxNumber, notes })),
      payments: () => data.payments.map(({ invoiceId, date, amount, method, reference }) => ({ invoice: data.invoices.find(i => i.id === invoiceId)?.number || invoiceId, date, amount, method, reference })),
      expenses: () => data.expenses.map(({ title, date, category, amount, vendor, method, description }) => ({ title, date, category, amount, vendor, method, description })),
    };
    exportCsv(kind, records[kind]());
  }
  return <Card><h2>Export your data</h2><div className="actions mt-4">{["Invoices", "Clients", "Payments", "Expenses"].map(kind => <Button key={kind} variant="outline" onClick={() => save(kind.toLowerCase())}>Export {kind.toLowerCase()}</Button>)}</div></Card>;
}

export function AccountForm({ user, remove, act, busy }) {
  const google = googleOnly(user);
  if (!remove && google) return <Card><p>You sign in with Google. Manage your password in your Google account.</p></Card>;
  return <Card><h2>{remove ? "Permanently delete your account" : "Change your password"}</h2>
    {remove && <p className="muted mt-2">This removes your InvoiceFlow account and its workspace records. Manage any separately billed membership with its provider before deleting your account.</p>}
    <form className="auth-form" onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const form = event.currentTarget;
      void act(async () => {
        if (remove && fields.get("confirmation") !== "DELETE") throw new Error("Type DELETE to confirm.");
        if (!remove && fields.get("newPassword") !== fields.get("repeatPassword")) throw new Error("The new passwords must match.");
        if (google) await reauthenticateWithPopup(user, new GoogleAuthProvider());
        else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, fields.get("password")));
        if (remove) {
          const token = await user.getIdToken(true);
          const { data, error } = await requireSupabase().functions.invoke(links.deleteAccountFunction, {
            body: { confirmation: "DELETE" }, headers: { Authorization: "Bearer " + token },
          });
          if (error || data?.success !== true) throw new Error("Account deletion could not be confirmed. Contact support or retry.");
          await signOut(firebaseAuth);
        } else {
          await updatePassword(user, fields.get("newPassword"));
          form.reset();
        }
      }, remove ? undefined : "Password updated.");
    }}>
      {!google && <Field label="Current password" name="password" type="password" autoComplete="current-password" required />}
      {remove ? <Field label="Type DELETE to confirm" name="confirmation" required pattern="DELETE" /> : <>
        <Field label="New password" name="newPassword" type="password" minLength={8} autoComplete="new-password" required />
        <Field label="Confirm new password" name="repeatPassword" type="password" minLength={8} autoComplete="new-password" required />
      </>}
      <div><Button disabled={busy}>{busy ? "Working…" : remove ? "Permanently delete account" : "Change password"}</Button></div>
    </form>
  </Card>;
}
