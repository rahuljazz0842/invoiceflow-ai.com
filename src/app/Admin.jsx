import { useEffect, useState } from "react";
import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup } from "@firebase/auth";
import * as Tabs from "@radix-ui/react-tabs";
import { Button } from "../components/ui/button";
import { Card, Dialog, Field, Table } from "../components/ui/workspace";
import { adminRequest, allowed, permissionLabels } from "./services/admin";
import { Incidents } from "./Incidents";
import { uid } from "./utils/finance";

const timestamp = value => value ? new Date(value).toLocaleString() : "—";
const valueOf = event => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
};

export function Admin({ profile, profilePending, user }) {
  const [tab, setTab] = useState("");
  const [query, setQuery] = useState({ search: "" });
  const [result, setResult] = useState({});
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [target, setTarget] = useState(null);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [revision, setRevision] = useState(0);
  const tabs = [
    ["users", "Users", allowed(profile, "users.read") || allowed(profile, "users.create")],
    ["campaigns", "Announcements", allowed(profile, "notifications.send")],
    ["audit", "History", allowed(profile, "audit.read")],
    ["incidents", "Incidents", profile?.enabled && profile.role === "super"],
    ["pricing", "Pricing", profile?.enabled && profile.role === "super"],
  ].filter(([, , visible]) => visible);
  const current = tabs.some(([key]) => key === tab) ? tab : tabs[0]?.[0];
  const canRead = allowed(profile, "users.read");
  const google = !user.providerData.some(p => p.providerId === "password") && user.providerData.some(p => p.providerId === "google.com");

  useEffect(() => {
    if (!current || current === "incidents") { setBusy(false); return; }
    let active = true;
    setResult({});
    setBusy(true);
    async function read() {
      try {
        const args = current === "users" ? { action: "users", ...query } : { action: current };
        const response = current !== "users" || canRead ? await adminRequest(args) : {};
        const stats = current === "users" && canRead ? await adminRequest({ action: "stats" }) : null;
        if (active) setResult({ ...response, stats });
      } catch (error) {
        if (active) setFeedback({ error: error.message });
      } finally {
        if (active) setBusy(false);
      }
    }
    void read();
    return () => { active = false; };
  }, [current, query, revision, canRead]);

  function ask(title, request) {
    setFeedback(null);
    setConfirm({ title, request: { ...request, requestId: uid() } });
  }
  async function submit(event) {
    const fields = valueOf(event);
    setBusy(true);
    setFeedback(null);
    try {
      const token = await user.getIdTokenResult();
      if (confirm.reauthenticate || Date.now() / 1000 - Number(token.claims.auth_time || 0) > 900) {
        if (google) await reauthenticateWithPopup(user, new GoogleAuthProvider());
        else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, fields.confirmPassword));
        await user.getIdToken(true);
      }
      const outcome = await adminRequest(confirm.request);
      setConfirm(null);
      setTarget(null);
      setFeedback({ message: outcome.message || "The change was saved." });
      setRevision(value => value + 1);
    } catch (error) {
      if (error.code === "ADMIN_REAUTH_REQUIRED") setConfirm(value => ({ ...value, reauthenticate: true }));
      setFeedback({ error: error.message });
    } finally { setBusy(false); }
  }
  const [needsPassword, setNeedsPassword] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    let active = true;
    user.getIdTokenResult().then(token => {
      if (active) setNeedsPassword(confirm.reauthenticate || Date.now() / 1000 - Number(token.claims.auth_time || 0) > 900);
    }).catch(() => { if (active) setNeedsPassword(true); });
    return () => { active = false; };
  }, [confirm, user]);
  if (profilePending) return <Card><div role="status" className="loading-indicator"><span className="sr-only">Checking administrator access</span></div></Card>;
  if (!tabs.length) return <Card><p>Administrator access is required.</p></Card>;

  return <div className="workspace-stack">
    <Card><Tabs.Root value={current} onValueChange={next => { setFeedback(null); setTab(next); }}>
      <Tabs.List className="auth-tabs admin-tabs" aria-label="Admin sections">{tabs.map(([key, label]) => <Tabs.Trigger key={key} value={key}>{label}</Tabs.Trigger>)}</Tabs.List>
    </Tabs.Root>{busy && current !== "users" && <p role="status" className="muted mt-2 loading-indicator">Loading admin section…</p>}</Card>
    {feedback && !confirm && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "alert" : "success"}>{feedback.error || feedback.message}</p>}
    {current === "users" && <>
      {canRead && <Card><h2>Accounts</h2>
        {result.stats && <p className="muted mt-2">{result.stats.total} total · {result.stats.trial} on trial · {result.stats.paid} paid · {result.stats.blocked} blocked</p>}
        <form className="actions admin-search mt-3" onSubmit={event => setQuery({ search: valueOf(event).search.trim() })}><Field label="Search by email or name" type="search" name="search" defaultValue={query.search} /><Button disabled={busy}>Search</Button></form>
        {busy && !result.users ? <p role="status" className="muted mt-4 loading-indicator">Loading accounts…</p> : <Table headers={["Select", "Account", "Status", "Action"]} empty={feedback?.error ? "Accounts could not be loaded." : "No matching accounts."} rows={(result.users || []).map(account => [
          account.uid, <input type="checkbox" aria-label={"Select " + account.email} checked={selected.includes(account.uid)} onChange={event => setSelected(list => event.target.checked ? [...list, account.uid] : list.filter(id => id !== account.uid))} />,
          <><strong>{account.name || account.email}</strong><p className="muted">{account.email}</p></>, account.disabled ? "Disabled" : account.verified ? "Verified" : "Unverified",
          <Button variant="outline" onClick={() => setTarget(account)}>Manage user</Button>,
        ])} />}
        {result.nextPageToken && <Button className="mt-2" variant="outline" onClick={() => setQuery({ ...query, pageToken: result.nextPageToken })}>Next page</Button>}
        {query.pageToken && <Button className="mt-2" variant="outline" onClick={() => setQuery({ search: query.search })}>First page</Button>}
      </Card>}
      {allowed(profile, "users.create") && <Card><h2>Add user account</h2><form className="form-grid admin-create" onSubmit={event => {
        const values = valueOf(event);
        event.currentTarget.reset();
        ask("Create this account?", { action: "create_user", ...values });
      }}><Field label="Name" name="name" required /><Field label="Email" name="email" type="email" required /><Field label="Temporary password" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <div><Button disabled={busy}>Review account</Button></div></form></Card>}
    </>}
    {current === "campaigns" && <Card><h2>Send an announcement</h2>
      <form className="auth-form" onSubmit={event => {
        const draft = valueOf(event);
        if (draft.audience === "selected" && !selected.length) return setFeedback({ error: "Select recipients on the Users tab first." });
        ask("Send this announcement?", { action: "send_message", ...draft, uids: selected });
      }}>
        <Field label="Title" name="title" required /><Field label="Message" name="body" multiline required />
        <Field label="Audience" name="audience" options={[["selected", "Selected users (" + selected.length + ")"], ["all", "All users"]]} />
        <div><Button disabled={busy}>Review announcement</Button></div>
      </form>
      <Table headers={["Announcement", "Date", "Status", "Action"]} empty="No announcement campaigns." rows={(result.campaigns || []).map(campaign => [
        campaign.id, campaign.title, timestamp(campaign.created_at), campaign.status,
        <Button variant="outline" onClick={() => ask("Process pending and failed deliveries?", { action: "process_campaign", campaignId: campaign.id, retryFailed: true })}>Process delivery</Button>,
      ])} />
    </Card>}
    {current === "audit" && <Card><h2>Audit history</h2><Table headers={["Action", "Target", "Outcome", "Date"]} empty="No audit events." rows={(result.events || []).map(event => [event.id, event.action, event.target_uid || "—", event.outcome, timestamp(event.created_at)])} /></Card>}
    {current === "incidents" && <Incidents />}
    {current === "pricing" && result.plans && <Pricing key={revision} result={result} ask={ask} busy={busy} />}
    {target && !confirm && <Dialog title={"Manage " + (target.email || target.uid)} close={() => setTarget(null)}>
      <p className="muted">Trial ends {timestamp(target.subscription?.trial_ends_at)} · Paid access until {timestamp(target.subscription?.paid_until)}</p>
      {allowed(profile, "users.manage") && <Button variant="outline" className="mt-3" onClick={() => ask(target.disabled ? "Enable this account?" : "Disable this account?", { action: "set_disabled", uid: target.uid, disabled: !target.disabled })}>{target.disabled ? "Enable account" : "Disable account"}</Button>}
      {allowed(profile, "subscriptions.manage") && <form className="auth-form" onSubmit={event => {
        const fields = valueOf(event);
        const action = event.nativeEvent.submitter.value;
        ask({ grant_access: "Grant Pro access?", revoke_access: "Revoke access and stop autopay?", clear_access: "Remove the access override?" }[action],
          { action, uid: target.uid, days: Number(fields.days), reason: fields.reason });
      }}><Field label="Days to grant" name="days" type="number" min={1} max={3650} defaultValue={30} /><Field label="Reason" name="reason" required />
        <div className="actions"><Button value="grant_access">Grant access</Button><Button value="revoke_access" variant="outline">Revoke access</Button><Button value="clear_access" variant="outline">Clear override</Button></div>
      </form>}
      {profile.role === "super" && target.admin?.role !== "super" && <form className="auth-form" onSubmit={event => {
        event.preventDefault();
        const enabled = event.nativeEvent.submitter.value === "enable";
        const permissions = enabled ? new FormData(event.currentTarget).getAll("permission") : [];
        ask(enabled ? "Save administrator permissions?" : "Remove administrator access?", { action: "save_admin", uid: target.uid, enabled, permissions });
      }}><h3>Administrator permissions</h3>
        {Object.entries(permissionLabels).map(([key, label]) => <label key={key} className="check-field"><input type="checkbox" name="permission" value={key} defaultChecked={target.admin?.permissions?.includes(key)} />{label}</label>)}
        <div className="actions"><Button value="enable">Save permissions</Button>{target.admin && <Button variant="outline" value="disable">Remove administrator access</Button>}</div>
      </form>}
    </Dialog>}
    {confirm && <Dialog title={confirm.title} close={() => setConfirm(null)} busy={busy}>
      <form className="auth-form" onSubmit={submit}>
        {feedback?.error && <p className="alert" role="alert">{feedback.error}</p>}
        {needsPassword && !google && <Field label="Confirm your password" name="confirmPassword" autoComplete="current-password" type="password" required />}
        {needsPassword && google && <p>Confirm your identity using Google.</p>}
        <div className="actions"><Button type="button" variant="outline" disabled={busy} onClick={() => setConfirm(null)}>Cancel</Button><Button disabled={busy}>Confirm</Button></div>
      </form>
    </Dialog>}
  </div>;
}

function Pricing({ result, ask, busy }) {
  const currencies = [...new Set(result.plans.map(plan => plan.currency))];
  const [currency, setCurrency] = useState(currencies[0] || "INR");
  const plans = result.plans.filter(plan => plan.currency === currency);
  return <Card><h2>Pricing and trial</h2>
    <form className="actions admin-pricing-fields mt-3" onSubmit={event => ask("Save the trial length?", { action: "save_trial", trialDays: Number(valueOf(event).trialDays) })}>
      <Field label="Trial length in days" name="trialDays" type="number" min={1} defaultValue={result.trialDays} required /><Button disabled={busy}>Review trial length</Button>
    </form>
    <div className="admin-pricing-currency mt-4"><Field label="Currency" options={currencies} value={currency} onChange={event => setCurrency(event.target.value)} /></div>
    {plans.some(p => p.months === 1) && plans.some(p => p.months === 12) && <form key={currency} className="actions admin-pricing-fields mt-4" onSubmit={event => ask("Save prices for " + currency + "?", { action: "save_pricing", currency, ...valueOf(event) })}>
      <Field label="Monthly price" name="monthly" type="number" min="0.01" step="0.01" defaultValue={(plans.find(p => p.months === 1).amount / 100).toFixed(2)} required />
      <Field label="Yearly price" name="yearly" type="number" min="0.01" step="0.01" defaultValue={(plans.find(p => p.months === 12).amount / 100).toFixed(2)} required />
      <div><Button disabled={busy}>Review prices</Button></div>
    </form>}
  </Card>;
}
