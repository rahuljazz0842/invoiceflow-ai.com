import { useEffect, useRef, useState } from "react";
import { signOut } from "@firebase/auth";
import { BellRinging, ChartBar, House, Receipt, Gear, Users, Wallet, FileText, MagnifyingGlass, Bell, Megaphone, BookOpen, Shield, IdentificationCard, Key, SignOut, Question, SidebarSimple, DownloadSimple, FilePlus, ArrowClockwise, CaretDown, EnvelopeSimple } from "@phosphor-icons/react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/workspace";
import { ServicePage as Dialog, useServicePage } from "./ServicePage";
import { links } from "../links";
import { AppBrand } from "./AppEntry";
import { requireSupabase } from "./lib/supabase";
import { firebaseAuth } from "./lib/firebase";
import { loadData, saveBusiness, saveEntity, saveInvoice, recordPayment, deleteEntity, removeInvoice } from "./services/repository";
import { acknowledgeSubscriptionNotice, subscriptionStatus, SubscriptionRequiredError } from "./services/subscriptions";
import { balance, round, todayISO, uid } from "./utils/finance";
import { BusinessSetup, blankBusiness, blankInvoice, businessFields, clientFields, expenseFields, InvoiceForm, RecordForm } from "./forms";
import { ClientDetail, Clients, Expenses, InvoiceDetail, Invoices, Overview, Payments, Settings } from "./views";
import { EmailForm, PaymentForm } from "./actions";
import { AccountForm, Announcements, ContactSupport, Exports, Help, Membership, Notifications, Search } from "./parity";
import { Recovery, ReminderSettings } from "./recovery";
import { Admin } from "./Admin";
import { adminProfile, allowed } from "./services/admin";
import "./dialogs.css";
import { SidebarDivider } from "./SidebarDivider";

const pages = [
  ["", "Dashboard", House], ["invoices", "Invoices", FileText], ["clients", "Clients", Users],
  ["payments", "Payments", Wallet], ["recovery", "Recovery", BellRinging], ["expenses", "Expenses", Receipt],
  ["analytics", "Analytics", ChartBar], ["search", "Search", MagnifyingGlass], ["notifications", "Notifications", Bell],
  ["announcements", "Announcements", Megaphone], ["settings", "Settings", Gear], ["help", "Help", BookOpen], ["contact-support", "Contact support", EnvelopeSimple],
  ["membership", "Membership", IdentificationCard], ["reminder-settings", "Reminder settings", BellRinging],
  ["privacy", "Privacy policy", Shield], ["terms", "Terms and conditions", BookOpen],
  ["delete-account", "Delete account", Shield], ["change-password", "Change password", Key],
  ["exports", "Data exports", DownloadSimple], ["admin", "Admin panel", Shield],
];
const getRoute = () => location.pathname.split("/").filter(Boolean).slice(1);
const errorText = error => error?.message || "The request could not be completed. Please try again.";

export default function Workspace({ user }) {
  const [collapsed, setCollapsed] = useState(false);
  const [route, setRoute] = useState(getRoute);
  const [page, id] = route;
  const [data, setData] = useState(null);
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const announcementRequest = useRef(0);
  const [admin, setAdmin] = useState(undefined);
  const [loadError, setLoadError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [modal, setModal] = useServicePage(user.uid);
  const [busy, setBusy] = useState(false);
  const [appearance, setAppearance] = useState(() => localStorage.getItem("invoiceflow-web-appearance") || "light");
  const lock = useRef(false);
  const loadVersion = useRef(0);

  async function refresh() {
    const version = ++loadVersion.current;
    try {
      const latest = await loadData();
      if (version === loadVersion.current) {
        setData(latest);
        setLoadError(null);
      }
    } catch (error) {
      if (version === loadVersion.current) {
        setLoadError(error);
        setData(null);
      }
    }
  }
  useEffect(() => {
    const pop = () => { setRoute(getRoute()); setFeedback(null); };
    const focus = () => { if (!document.hidden && !lock.current) void refresh(); };
    const timer = window.setInterval(focus, 60000);
    document.addEventListener("visibilitychange", focus);
    addEventListener("popstate", pop);
    addEventListener("focus", focus);
    void refresh();
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", focus);
      loadVersion.current += 1;
      removeEventListener("popstate", pop);
      removeEventListener("focus", focus);
    };
  }, []);

  function go(path = "") {
    if (modal) setModal(null);
    history.pushState(null, "", "/app" + (path ? "/" + path : ""));
    setRoute(getRoute());
    setFeedback(null);
    window.scrollTo(0, 0);
  }
  function navigate(event, path) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    go(path);
  }
  function open(type, entry, extra) {
    setFeedback(null);
    setModal({ type, entry, extra });
  }
  async function act(action, message, next) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      setModal(null);
      if (next !== undefined) go(next);
      await refresh();
      if (message) setFeedback({ message, success: true });
      return true;
    } catch (error) {
      if (error?.code === "auth/user-token-expired" || error?.code === "auth/user-disabled") {
        await signOut(firebaseAuth);
      } else setFeedback({ message: errorText(error), success: false });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    adminProfile().then(({ admin }) => {
      if (active) setAdmin(admin);
    }).catch(() => { if (active) setAdmin(null); });
    return () => { active = false; };
  }, [page === "admin", user.uid]);
  const canOpenAdmin = Boolean(admin?.enabled && (
    admin.role === "super" ||
    ["users.read", "users.create", "notifications.send", "audit.read"].some(permission => allowed(admin, permission))
  ));
  const redirectFromAdmin = page === "admin" && admin !== undefined && !canOpenAdmin;
  useEffect(() => {
    if (!redirectFromAdmin) return;
    history.replaceState(null, "", "/app");
    setRoute(getRoute());
    window.scrollTo(0, 0);
  }, [redirectFromAdmin]);

  useEffect(() => {
    let active = true;
    let timer;
    async function updateAnnouncements() {
      const request = ++announcementRequest.current;
      try {
        const { data, error } = await requireSupabase().rpc("my_admin_messages");
        if (active && !error && request === announcementRequest.current) {
          setUnreadAnnouncements((data || []).filter(message => !message.read_at).length);
        }
      } catch {
        // Preserve the last known count and retry on the next poll.
      } finally {
        if (active) timer = setTimeout(updateAnnouncements, 30000);
      }
    }
    void updateAnnouncements();
    return () => { active = false; clearTimeout(timer); };
  }, [user.uid]);

  function updateUnreadAnnouncements(messages) {
    announcementRequest.current++;
    setUnreadAnnouncements(messages.filter(message => !message.read_at).length);
  }

  const seenKey = "invoiceflow-notifications-seen-" + user.uid;
  const [seenNotifications, setSeenNotifications] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(seenKey) || "[]")); }
    catch { return new Set(); }
  });
  const notifications = data?.notifications;
  useEffect(() => {
    if (page !== "notifications" || !notifications) return;
    const seen = notifications.map(notification => notification.id);
    setSeenNotifications(new Set(seen));
    try { localStorage.setItem(seenKey, JSON.stringify(seen)); }
    catch { /* Keep the seen state for this session. */ }
  }, [page, notifications, seenKey]);
  const newNotifications = page === "notifications" ? 0 :
    notifications?.filter(notification => !notification.read && !seenNotifications.has(notification.id)).length || 0;

  const section = pages.find(([key]) => key === (page || ""));
  const b = data?.business;
  function startInvoice(clientId) {
    if (!data.clients.length) return open("client", null, "invoice");
    return open("invoice", blankInvoice(b, clientId));
  }
  const invoice = page === "invoices" && id ? data?.invoices.find(row => row.id === id) : null;
  const client = page === "clients" && id ? data?.clients.find(row => row.id === id) : null;
  const feedbackBox = feedback && <p role={feedback.success ? "status" : "alert"} className={feedback.success ? "success" : "alert"}>{feedback.message}</p>;

  return <div className="workspace" data-admin={page === "admin" ? "true" : undefined} data-collapsed={collapsed} data-appearance={appearance}>
    <aside className="app-sidebar" id="workspace-sidebar">
      <SidebarDivider collapsed={collapsed} />
      <SidebarScrollDown />
      <AppBrand />
      <nav aria-label="Workspace navigation">
        {[
          ["Workspace", ["", "invoices", "clients", "payments", "expenses", "recovery"]],
          ["Insights", ["analytics", "exports"]],
          ["Manage", ["search", "notifications", "announcements", "settings", "membership", "help", "contact-support", ...(canOpenAdmin ? ["admin"] : [])]],
        ].map(([group, paths]) => <div className="nav-group" key={group}>
          {group !== "Workspace" && <span className="nav-group-title">{group}</span>}
          {paths.map(path => {
            const [, label, Icon] = pages.find(([key]) => key === path);
            const unread = path === "announcements" && page !== "announcements" ? unreadAnnouncements : path === "notifications" ? newNotifications : 0;
            const accessibleLabel = unread ? label + ", " + unread + " unread" : label;
            return <a key={path} title={accessibleLabel} aria-label={accessibleLabel} href={path ? "/app/" + path : "/app"}
              aria-current={(page || "") === path ? "page" : undefined}
              onClick={event => navigate(event, path)}><Icon size={19} aria-hidden="true" /><span>{label}</span>{unread > 0 && <b className={path === "notifications" ? "announcement-badge notification-badge" : "announcement-badge"} aria-hidden="true">{unread > 99 ? "99+" : unread}</b>}</a>;
          })}
        </div>)}
      </nav>
      <Button className="sidebar-signout" variant="outline" disabled={busy} onClick={() => act(() => signOut(firebaseAuth))}><SignOut size={17} weight="fill" aria-hidden="true" />Sign out</Button>
    </aside>
    <main className="app-content">
        <div className="workspace-toolbar"><button type="button" className="sidebar-toggle" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><SidebarSimple size={20}/></button>
          <a href="/app/search" onClick={e => navigate(e, "search")}><MagnifyingGlass size={18} />Search workspace</a>
          <a href="/app/notifications" className="toolbar-notifications" aria-label={newNotifications ? "Notifications, " + newNotifications + " new" : "Notifications"} onClick={e => navigate(e, "notifications")}><Bell size={20} />{newNotifications > 0 && <b className="announcement-badge notification-badge" aria-hidden="true">{newNotifications > 99 ? "99+" : newNotifications}</b>}</a>
          <a href="/app/settings" aria-label="Business settings" onClick={e => navigate(e, "settings")}><Gear size={20} /></a>
          <span className="toolbar-user" title={user.email || ""}><span>{b?.name || user.displayName || user.email}</span><i aria-hidden="true">{(b?.name || user.displayName || user.email || "?").trim().charAt(0).toUpperCase()}</i></span>
        </div>
      {page !== "help" && <Button className="floating-help" onClick={() => go("help")}><Question size={17} weight="fill" aria-hidden="true" />Help</Button>}
      <div className="app-panel">
      {data && <SubscriptionWelcome hidden={Boolean(modal)} onMembership={() => go("membership")} />}
      <header className="app-heading"><div><h1>{section?.[1] || "Page unavailable"}</h1>
        <div className="workspace-crumb"><a href="/app" onClick={e => navigate(e, "")}>Home</a><span aria-hidden="true">/</span>{page ? <><a href="/app" onClick={e => navigate(e, "")}>Workspace</a><span aria-hidden="true">/</span></> : null}{section?.[1]}</div></div>
        <div className="actions">{b && <Button onClick={() => startInvoice()}><FilePlus size={17} weight="fill" aria-hidden="true" />New invoice</Button>}<Button className="mobile-signout" variant="outline" disabled={busy} onClick={() => act(() => signOut(firebaseAuth))}><SignOut size={17} weight="fill" aria-hidden="true" />Sign out</Button></div>
      </header>
      {busy && !modal && <p role="status" className="muted loading-indicator">Working…</p>}
      {!modal && feedbackBox}
      {page !== "admin" && page !== "contact-support" && !data && !loadError && <Card><p role="status" className="loading-indicator">Loading your workspace…</p></Card>}
      {page !== "admin" && page !== "contact-support" && loadError && <Card>
        <h2>{loadError instanceof SubscriptionRequiredError ? "Active membership required" : "Workspace unavailable"}</h2>
        <p className="muted mt-2" role="alert">{errorText(loadError)}</p>
        <div className="actions mt-4">
          <Button variant="outline" onClick={refresh}><ArrowClockwise size={17} weight="fill" aria-hidden="true" />Retry</Button>
          {canOpenAdmin && <Button onClick={() => go("admin")}>Open admin panel</Button>}
          {loadError instanceof SubscriptionRequiredError && <Button variant="outline" onClick={() => go("membership")}>View membership</Button>}
          <Button variant="outline" asChild><a href={links.support}><EnvelopeSimple size={17} weight="fill" aria-hidden="true" />Contact support</a></Button>
        </div>
      </Card>}

      {page === "admin" && !redirectFromAdmin && <Admin profile={admin} profilePending={admin === undefined} user={user} />}
      {page === "membership" && <Membership onAccessChange={refresh} />}
      {page === "announcements" && <Announcements onMessagesChange={updateUnreadAnnouncements} />}
      {page === "contact-support" && <ContactSupport user={user} />}
      {["help", "terms", "privacy"].includes(page) && <Help page={page} go={go} />}
      {["change-password", "delete-account"].includes(page) && <AccountForm key={page} user={user} remove={page === "delete-account"} act={act} busy={busy} />}
      {data && !b && ["", "settings", "invoices", "clients", "payments", "expenses", "analytics", "exports", "recovery", "search", "reminder-settings", "notifications"].includes(page || "") && <Card><h2>Set up your business</h2><p className="muted">Add your business details and invoice defaults to get started.</p>
        <BusinessSetup initial={blankBusiness(user.email)} busy={busy} onSave={record => act(() => saveBusiness(record), "Business profile saved.", "")} />
      </Card>}
      {data && b && <>
        {(!page || page === "analytics") && <Overview key={page || "dashboard"} data={data} dashboard={!page} startInvoice={startInvoice} open={open} go={go} />}
        {page === "invoices" && (!id ? <Invoices data={data} go={go} /> : invoice ? <InvoiceDetail invoice={invoice} data={data} open={open} go={go} /> : <Card>Invoice unavailable.</Card>)}
        {page === "clients" && (!id ? <Clients data={data} open={open} go={go} /> : client ? <ClientDetail data={data} client={client} open={open} go={go} startInvoice={startInvoice} /> : <Card>Client unavailable.</Card>)}
        {page === "expenses" && <Expenses data={data} open={open} />}
        {page === "payments" && <Payments data={data} go={go} />}
        {page === "recovery" && <Recovery data={data} go={go} open={open} />}
        {page === "search" && <Search data={data} go={go} open={open} />}
        {page === "notifications" && <Notifications data={data} act={act} busy={busy} />}
        {page === "reminder-settings" && <ReminderSettings data={data} open={open} act={act} busy={busy} />}
        {page === "exports" && <Exports data={data} />}
        {page === "settings" && <div className="workspace-stack"><Exports data={data} /><Settings data={data} user={user} open={open} go={go} appearance={appearance} changeAppearance={next => {
          localStorage.setItem("invoiceflow-web-appearance", next);
          setAppearance(next);
        }} /></div>}
        {!section && <Card><Button onClick={() => go()}>View dashboard</Button></Card>}
      </>}
      {modal && b && <Dialog busy={busy} sheet={["invoice", "client", "expense", "business"].includes(modal.type)}
        title={{ invoice: modal.extra ? "Edit invoice" : "New invoice", client: modal.entry ? "Edit client" : "Add client",
          expense: modal.entry ? "Edit expense" : "Add expense", business: "Edit business profile", template: "Edit reminder template", payment: "Record payment",
          email: modal.extra ? "Send payment reminder" : "Send invoice", "delete-invoice": "Delete invoice?", "delete-expense": "Delete expense?",
        }[modal.type]} close={() => { setModal(null); setFeedback(null); }}>
        {feedbackBox}
        {modal.type === "business" && <RecordForm initial={b} specs={businessFields} business busy={busy} onSave={record => act(() => saveBusiness(record), "Business profile saved.")} />}
        {modal.type === "template" && <RecordForm initial={modal.entry} specs={[["name", "Template name", { required: true }], ["subject", "Email subject", { required: true }], ["body", "Message", { required: true, multiline: true }]]}
          busy={busy} onSave={record => act(() => saveEntity("templates", record), "Reminder template saved.")} />}
        {modal.type === "client" && <RecordForm initial={modal.entry || { id: uid(), businessId: b.id, name: "", company: "", email: "", phone: "", address: "", country: "", taxNumber: "", notes: "" }}
          specs={clientFields} busy={busy} onSave={record => {
            if (!record.name.trim()) return setFeedback({ message: "Enter a client name." });
            const after = modal.extra === "invoice" ? undefined : "clients/" + record.id;
            void act(() => saveEntity("clients", record), "Client saved.", after).then(saved => {
              if (saved && modal.extra === "invoice") open("invoice", blankInvoice(b, record.id));
            });
          }} />}
        {modal.type === "expense" && <RecordForm initial={modal.entry || { id: uid(), businessId: b.id, title: "", category: "Software", amount: "", date: todayISO(), vendor: "", method: "Bank Transfer", description: "" }}
          specs={expenseFields} busy={busy} expense onSave={record => act(() => saveEntity("expenses", { ...record, amount: round(record.amount) }), "Expense saved.", "expenses")} />}
        {modal.type === "invoice" && <InvoiceForm data={data} initial={modal.entry} busy={busy} editing={modal.extra} onSave={(record, advance, setSaved) => {
          void act(async () => {
            if (!modal.invoiceSaved) {
              await saveInvoice({
                ...record, number: record.number.trim(), items: record.items.map(item => ({ ...item, discount: Number(item.discount || 0) })), discount: Number(record.discount || 0),
              });
              if (advance) {
                setSaved(true);
                setModal(current => ({ ...current, invoiceSaved: true }));
              }
            }
            if (advance) {
              try { await recordPayment(advance); }
              catch { throw new Error("The invoice was saved. The advance payment could not be confirmed. Retry the payment or check the invoice payment history."); }
            }
          }, advance ? "Invoice and advance payment saved." : record.status === "Draft" ? "Draft saved." : "Invoice saved.", "invoices/" + record.id);
        }} />}
        {modal.type === "payment" && <PaymentForm invoice={modal.entry} remaining={balance(modal.entry, data.payments)} busy={busy} onSave={record => act(() => recordPayment(record), "Payment recorded.")} />}
        {modal.type === "email" && <EmailForm data={data} invoice={modal.entry} reminder={modal.extra} busy={busy} act={act} />}
        {modal.type.startsWith("delete-") && <>
          <p>This permanently removes the {modal.type.split("-")[1]}.</p>
          <div className="actions mt-4">
            <Button variant="outline" disabled={busy} onClick={() => setModal(null)}>Keep record</Button>
            <Button disabled={busy} onClick={() => modal.type === "delete-invoice"
              ? act(() => removeInvoice(modal.entry.id), "Invoice deleted.", "invoices")
              : act(() => deleteEntity("expenses", modal.entry.id), "Expense deleted.", "expenses")}>Delete record</Button>
          </div>
        </>}
      </Dialog>}
      </div>
    </main>
  </div>;
}

function SubscriptionWelcome({ hidden, onMembership }) {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    subscriptionStatus().then(result => { if (active) setStatus(result); }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function dismiss(viewMembership = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await acknowledgeSubscriptionNotice();
      setStatus(null);
      if (viewMembership) onMembership();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (hidden || !status || status.noticeSeen || status.paidActive || status.hasRecurring || status.adminBlocked) return null;
  return <Dialog title="Welcome to InvoiceFlow Pro" close={() => dismiss()} busy={busy}>
    <h3>{status.trialActive ? "Your free trial is ready" : "Check your workspace access"}</h3>
    <p className="muted mt-2">{status.trialActive
      ? "Your trial ends on " + new Date(status.trialEndsAt).toLocaleDateString() + "."
      : "Visit Membership to review your account access."}</p>
    {error && <p className="alert" role="alert">{error}</p>}
    <div className="actions mt-4">
      <Button disabled={busy} onClick={() => dismiss()}>Continue</Button>
      <Button disabled={busy} variant="outline" onClick={() => dismiss(true)}>View subscription details</Button>
    </div>
  </Dialog>;
}


function SidebarScrollDown() {
  const control = useRef(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    const sidebar = control.current?.closest(".app-sidebar");
    if (!sidebar) return;
    const update = () => setHasMore(sidebar.scrollHeight - sidebar.scrollTop - sidebar.clientHeight > 2);
    const observer = new ResizeObserver(update);
    observer.observe(sidebar);
    observer.observe(sidebar.querySelector("nav"));
    sidebar.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      sidebar.removeEventListener("scroll", update);
    };
  }, []);

  return <button ref={control} type="button" className="sidebar-scroll-down"
    hidden={!hasMore} aria-label="Scroll sidebar down" aria-controls="workspace-sidebar"
    onClick={() => {
      const sidebar = control.current.closest(".app-sidebar");
      sidebar.scrollBy({
        top: Math.round(sidebar.clientHeight * 0.65),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }}>
    <CaretDown size={16} weight="bold" aria-hidden="true" />
  </button>;
}