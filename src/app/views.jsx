import { CashFlowChart, StatusRings } from "./dashboardCharts";
import { exportCsv } from "./exportCsv";
import { useState } from "react";
import { BellRinging, ChartBar, FileText, Receipt, Wallet, DownloadSimple, Printer, PaperPlaneTilt, PencilSimple, Copy, Trash, UserPlus, FilePlus, IdentificationCard, Key, BookOpen, ShareNetwork } from "@phosphor-icons/react";
import { Button } from "../components/ui/button";
import { Card, Field, Table } from "../components/ui/workspace";
import { links } from "../links";
import { downloadFile, invoiceFile, printInvoice, shareFile } from "./documents";
import { blankInvoice, invoiceNumber } from "./forms";
import { Stats } from "./Stats";
import { overview } from "./overview";
import { balance, clientMetrics, collectible, date, daysLate, invoiceTotal, lineNet, money, paid, recoveryBucket, status, todayISO, uid } from "./utils/finance";

const includes = (query, ...values) => values.some(value => String(value || "").toLowerCase().includes(query.trim().toLowerCase()));
const latest = (list, field = "date") => [...list].sort((a, b) => b[field].localeCompare(a[field]));
const label = client => client?.company || client?.name || "Client";
const Status = ({ value }) => <span className="status-pill" data-status={value}>{value}</span>;
const Open = ({ children, action }) => <button type="button" className="text-action" onClick={action}>{children}</button>;

function DashboardStats({ result, cash, go }) {
  const cards = [
    ["Revenue received this month", cash(result.revenue), "Revenue trend", Wallet, "rose", "analytics"],
    ["Outstanding balances", cash(result.outstanding), "Across open invoices", FileText, "teal", "invoices"],
    ["Overdue amount", cash(result.overdueAmount), result.overdue.length + " overdue", BellRinging, "amber", "recovery"],
    ["Collection health", result.rate + "%", "Share collected", ChartBar, "green", "analytics"],
  ];
  const series = ["revenue", "outstanding", "overdueAmount", "rate"];
  return <Stats cards={cards.map(([name, value, detail, Icon, tone, route], index) => ({
    name, value, detail, Icon, tone, action: () => go(route),
    trend: result.points.map(point => point[series[index]]),
  }))} />;
}

function InvoiceTable({ rows, data, go, recovery = false }) {
  return <Table headers={["Invoice", "Client", "Due date", "Status", recovery ? "Priority" : "Total", "Balance due"]}
    empty={recovery ? "No invoices need payment follow-up." : "No invoices match this view."}
    rows={rows.map(i => [i.id, <Open action={() => go("invoices/" + i.id)}>{i.number}</Open>,
      label(data.clients.find(c => c.id === i.clientId)), date(i.dueDate), <Status value={status(i, data.payments)} />,
      recovery ? recoveryBucket(i) : money(invoiceTotal(i), i.currency), money(balance(i, data.payments), i.currency)])} />;
}
export function Overview({ data, dashboard, startInvoice, open, go }) {
  const [period, setPeriod] = useState(dashboard ? "6 months" : "This month");
  const [from, setFrom] = useState(todayISO);
  const [to, setTo] = useState(todayISO);
  const invalid = !dashboard && period === "Custom" && (!from || !to || from > to);
  const result = overview(data, period, dashboard, from, to);
  const cash = amount => money(amount, data.business.currency);
  return <div className={dashboard ? "workspace-stack dashboard-grid" : "workspace-stack reports-grid"}>
    {dashboard && <Card className="quick-actions"><h2>Quick actions</h2><div className="actions">
      <Button onClick={() => startInvoice()}><FilePlus size={17} weight="fill" aria-hidden="true" />New invoice</Button>
      <Button variant="outline" onClick={() => open("client")}><UserPlus size={17} weight="fill" aria-hidden="true" />Add client</Button>
      <Button variant="outline" onClick={() => open("expense")}><Receipt size={17} weight="fill" aria-hidden="true" />Add expense</Button>
    </div></Card>}
    {!dashboard && <Card><div className="form-grid">
      <Field label="Reporting period" value={period} onChange={e => setPeriod(e.target.value)} options={["This month", "Last month", "3 months", "6 months", "Year", "Custom"]} />
      {period === "Custom" && <><Field label="From" type="date" value={from} onChange={e => setFrom(e.target.value)} /><Field label="To" type="date" value={to} onChange={e => setTo(e.target.value)} /></>}
    </div>{invalid && <p className="alert" role="alert">Enter a valid date range.</p>}</Card>}
    {!invalid && <>
      {dashboard ? <DashboardStats result={result} cash={cash} go={go} /> : <Stats values={[["Revenue", cash(result.revenue)], ["Expenses", cash(result.expenses)], ["Net income", cash(result.revenue - result.expenses)],
        ["Average invoice", cash(result.average)], ["Outstanding balances", cash(result.outstanding)], ["Overdue amount", cash(result.overdueAmount)]]} />}
      <Card className="revenue-panel"><div className="split-heading"><h2>{dashboard ? "Revenue trend" : "Revenue and expenses"}</h2>
        {dashboard && <Field label="Trend period" value={period} onChange={e => setPeriod(e.target.value)} options={["7 days", "30 days", "3 months", "6 months", "1 year"]} />}
        {!dashboard && <p className="muted">Last six months</p>}
      </div>
      <CashFlowChart points={result.points} cash={cash} /></Card>
      {dashboard && <>
        <Card className="status-panel"><h2>Invoice status this month</h2><StatusRings rows={result.breakdown} /></Card>
        <Card className="collection-panel"><h2>Invoice collection progress</h2>
          {result.overdue.length === 0 && <p className="empty-state">No overdue invoices.</p>}
          {result.overdue.slice(0,5).map(invoice => {
            const total = invoiceTotal(invoice);
            const percent = total ? Math.min(100,Math.round(100 * paid(invoice,data.payments) / total)) : 0;
            return <div className="collection-row" key={invoice.id}><Open action={() => go("invoices/" + invoice.id)}>{invoice.number}</Open><span>{percent}% collected</span><progress value={percent} max="100" aria-label={invoice.number + " collected"} /></div>;
          })}
        </Card>
        <Card className="client-panel"><h2>Top clients this month</h2><Table headers={["Client","Received"]} empty="No payments received this month." rows={result.topClients.slice(0,5).map(({client,received}) => [client.id,<Open action={() => go("clients/" + client.id)}>{label(client)}</Open>,cash(received)])}/></Card>
      </>}
      {dashboard && <Card className="overdue-panel"><div className="split-heading"><h2>Overdue invoices</h2><Button variant="outline" onClick={() => go("recovery")}><BellRinging size={17} weight="fill" aria-hidden="true" />Payment recovery</Button></div>
        <InvoiceTable data={data} rows={result.overdue} go={go} recovery />
      </Card>}
      {!dashboard && <>
        <Card><h2>Payment status</h2><p className="muted">Invoices issued during the selected period</p>
          <Table headers={["Status", "Invoices"]} rows={result.breakdown.map(({ value, count }) => [value, <Status value={value} />, count])} /></Card>
        <Card><h2>Top clients</h2><p className="muted">Payments received in the selected period</p>
          <Table headers={["Client", "Received"]} empty="No client payments this period." rows={result.topClients.map(({ client, received }) => [
            client.id, <Open action={() => go("clients/" + client.id)}>{label(client)}</Open>, cash(received),
          ])} /></Card>
        <Card><h2>Monthly invoices</h2><p className="muted">Rolling six months</p>
          <Table headers={["Month", "Invoices"]} rows={result.points.map(({ label, invoices }) => [label, label, invoices])} /></Card>
        <Card><h2>Business insights</h2><p className="mt-2">Average payment time <strong>{result.averagePaymentDays} days</strong></p></Card>
      </>}
    </>}
  </div>;
}

export function Invoices({ data, go, recovery = false }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const rows = latest(data.invoices, recovery ? "dueDate" : "issueDate").filter(i => {
    if (recovery && (!collectible(i) || !balance(i, data.payments) || !recoveryBucket(i))) return false;
    const client = data.clients.find(c => c.id === i.clientId);
    return includes(query, i.number, i.subject, client?.company, client?.name) &&
      (filter === "All statuses" || status(i, data.payments) === filter);
  });
  if (recovery) rows.sort((a, b) => b.dueDate === a.dueDate ? 0 : a.dueDate.localeCompare(b.dueDate));
  return <Card><div className="form-grid search-fields">
    <Field label={recovery ? "Search payment follow-ups" : "Search invoices"} type="search" value={query} onChange={e => setQuery(e.target.value)} />
    <Field label="Invoice status" value={filter} onChange={e => setFilter(e.target.value)} options={["All statuses", "Draft", "Sent", "Viewed", "Partially Paid", "Paid", "Overdue", "Cancelled"]} />
  </div><InvoiceTable rows={rows} data={data} go={go} recovery={recovery} /></Card>;
}

export function InvoiceDetail({ invoice: i, data, open, go }) {
  const [error, setError] = useState("");
  const client = data.clients.find(c => c.id === i.clientId);
  const payments = latest(data.payments.filter(p => p.invoiceId === i.id));
  const remaining = balance(i, data.payments);
  const current = status(i, data.payments);
  const cash = amount => money(amount, i.currency);
  const history = latest([...data.activities.filter(a => a.invoiceId === i.id), ...data.reminders.filter(r => r.invoiceId === i.id).map(r => ({
    ...r, title: r.status === "sent" ? "Reminder sent" : "Reminder composed",
  }))]);
  async function fileAction(action) {
    setError("");
    try { await action(); } catch (failure) {
      if (failure.name !== "AbortError") setError(failure.message || "The invoice document could not be opened.");
    }
  }
  function duplicate() {
    const b = data.business;
    const base = blankInvoice(b, i.clientId);
    open("invoice", { ...i, id: base.id, number: invoiceNumber(b), issueDate: base.issueDate, dueDate: base.dueDate,
      items: i.items.map(item => ({ ...item, id: uid() })), charges: (i.charges || []).map(item => ({ ...item, id: uid() })), status: "Draft" });
  }
  return <div className="workspace-stack">
    <div><Open action={() => go("invoices")}>Back to invoices</Open></div>
    <Card><div className="split-heading"><div><h2>{i.number}</h2><p className="muted">{i.subject || i.docType || "Invoice"} · {label(client)}</p></div><Status value={current} /></div>
      <dl className="details-grid"><div><dt>Issued</dt><dd>{date(i.issueDate)}</dd></div><div><dt>Due</dt><dd>{date(i.dueDate)}</dd></div><div><dt>Currency</dt><dd>{i.currency}</dd></div></dl>
      <div className="actions">
        {collectible(i) && remaining > 0 && <Button onClick={() => open("payment", i)}><Wallet size={17} weight="fill" aria-hidden="true" />Record payment</Button>}
        <Button variant="outline" onClick={() => fileAction(() => downloadFile(invoiceFile(i, data)))}><DownloadSimple size={17} weight="fill" aria-hidden="true" />Download PDF</Button>
        <Button variant="outline" onClick={() => fileAction(() => shareFile(invoiceFile(i, data)))}><ShareNetwork size={17} weight="fill" aria-hidden="true" />{navigator.canShare ? "Share PDF" : "Save PDF to share"}</Button>
        <Button variant="outline" onClick={() => fileAction(() => printInvoice(i, data))}><Printer size={17} weight="fill" aria-hidden="true" />Print invoice</Button>
        {collectible(i) && <Button variant="outline" onClick={() => open("email", i, false)}><PaperPlaneTilt size={17} weight="fill" aria-hidden="true" />Send invoice</Button>}
        {collectible(i) && remaining > 0 && <Button variant="outline" onClick={() => open("email", i, true)}><BellRinging size={17} weight="fill" aria-hidden="true" />Send reminder</Button>}
        {!payments.length && <Button variant="outline" onClick={() => open("invoice", i, true)}><PencilSimple size={17} weight="fill" aria-hidden="true" />Edit invoice</Button>}
        <Button variant="outline" onClick={duplicate}><Copy size={17} weight="fill" aria-hidden="true" />Duplicate</Button>
        {!payments.length && <Button variant="outline" onClick={() => open("delete-invoice", i)}><Trash size={17} weight="fill" aria-hidden="true" />Delete</Button>}
      </div>{error && <p className="alert" role="alert">{error}</p>}
    </Card>
    <Stats values={[["Invoice total", cash(invoiceTotal(i))], ["Amount paid", cash(paid(i, data.payments))], ["Balance due", cash(remaining)]]} />
    <Card><h2>Line items</h2><Table headers={["Description", "Quantity", "Rate", "Tax", "Net amount"]}
      rows={i.items.map(item => [item.id, item.description, [item.quantity, item.unit].filter(Boolean).join(" "), cash(item.rate), item.tax + "%", cash(lineNet(item))])} /></Card>
    <Card><h2>Payment history</h2><Table headers={["Date", "Amount", "Method", "Reference"]} rows={payments.map(p => [p.id, date(p.date), cash(p.amount), p.method, p.reference || "—"])} empty="No payments recorded." /></Card>
    <Card><h2>Activity</h2><Table headers={["Activity", "Date"]} rows={history.map(a => [a.id, a.title, date(a.date)])} empty="No activity yet." /></Card>
  </div>;
}

export function Clients({ data, open, go }) {
  const [query, setQuery] = useState("");
  return <Card><div className="split-heading"><Field label="Search clients" type="search" value={query} onChange={e => setQuery(e.target.value)} /><Button onClick={() => open("client")}><UserPlus size={17} weight="fill" aria-hidden="true" />Add client</Button></div>
    <Table headers={["Client", "Contact", "Email", "Phone"]} rows={data.clients.filter(c => includes(query, c.name, c.company, c.email, c.phone)).map(c => [
      c.id, <Open action={() => go("clients/" + c.id)}>{label(c)}</Open>, c.name, c.email || "—", c.phone || "—",
    ])} empty="No clients match this view." />
  </Card>;
}
export function ClientDetail({ data, client, open, go, startInvoice }) {
  const related = data.invoices.filter(i => i.clientId === client.id);
  const invoiceById = new Map(related.map(invoice => [invoice.id, invoice]));
  const payments = latest(data.payments.filter(payment => invoiceById.has(payment.invoiceId)));
  const metrics = clientMetrics(client, related.filter(i => i.currency === data.business.currency), data.payments);
  const cash = amount => money(amount, data.business.currency);
  return <div className="workspace-stack"><div><Open action={() => go("clients")}>Back to clients</Open></div>
    <Card><div className="split-heading"><div><h2>{label(client)}</h2><p className="muted">{client.name}</p></div>
      <div className="actions"><Button onClick={() => startInvoice(client.id)}><FilePlus size={17} weight="fill" aria-hidden="true" />New invoice</Button><Button variant="outline" onClick={() => open("client", client)}><PencilSimple size={17} weight="fill" aria-hidden="true" />Edit client</Button></div></div>
      <dl className="details-grid">{[["Email", client.email], ["Phone", client.phone], ["Address", client.address], ["Country", client.country], ["Tax ID", client.taxNumber], ["Notes", client.notes]].filter(([, value]) => value).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
    </Card>
    <Stats values={[["Billed", cash(metrics.billed)], ["Paid", cash(metrics.received)], ["Outstanding", cash(metrics.outstanding)]]} />
    <Card><div className="split-heading"><h2>Payment insights</h2><Status value={metrics.risk} /></div><p className="muted mt-2">Average payment time: {metrics.averageDays} days</p></Card>
    <Card><h2>Related invoices</h2><InvoiceTable rows={latest(related, "issueDate")} data={data} go={go} /></Card>
    <Card><h2>Payment history</h2><Table headers={["Invoice", "Date", "Amount", "Method"]} empty="No payments recorded for this client." rows={payments.map(payment => {
      const invoice = invoiceById.get(payment.invoiceId);
      return [payment.id, <Open action={() => go("invoices/" + invoice.id)}>{invoice.number}</Open>, date(payment.date), money(payment.amount, invoice.currency), payment.method];
    })} /></Card>
  </div>;
}

export function Expenses({ data, open }) {
  const [query, setQuery] = useState("");
  const rows = latest(data.expenses).filter(e => includes(query, e.title, e.vendor, e.category));
  function exportExpenses() {
    exportCsv("expenses", rows.map(({ title, date, category, amount, vendor, method, description }) =>
      ({ title, date, category, amount, vendor, method, description, currency: data.business.currency })));
  }
  const categories = new Map();
  const currentMonth = todayISO().slice(0, 7);
  let total = 0;
  let monthTotal = 0;
  for (const expense of data.expenses) {
    total += expense.amount;
    if (expense.date.slice(0, 7) === currentMonth) monthTotal += expense.amount;
    categories.set(expense.category, (categories.get(expense.category) || 0) + expense.amount);
  }
  const cash = amount => money(amount, data.business.currency);
  return <div className="workspace-stack">
    <Stats values={[["Total expenses", cash(total)], ["This month", cash(monthTotal)]]} />
    <Card><h2>By category</h2><Table headers={["Category", "Amount", "Share"]} empty="No expenses yet." rows={[...categories].sort((a, b) => b[1] - a[1]).map(([category, amount]) => [category, category, cash(amount), total ? Math.round(100 * amount / total) + "%" : "0%"])} /></Card>
    <Card><div className="split-heading"><Field label="Search expenses" type="search" value={query} onChange={e => setQuery(e.target.value)} /><div className="actions"><Button variant="outline" onClick={exportExpenses} disabled={!rows.length}><DownloadSimple size={17} aria-hidden="true" />Export CSV</Button><Button onClick={() => open("expense")}><Receipt size={17} weight="fill" aria-hidden="true" />Add expense</Button></div></div>
    <Table headers={["Expense", "Date", "Category", "Method", "Amount", "Actions"]} empty="No expenses match this view."
      rows={rows.map(e => [e.id, <Open action={() => open("expense", e)}>{e.title}</Open>, date(e.date), e.category, e.method,
        money(e.amount, data.business.currency), <button className="text-action" aria-label={`Delete ${e.title}`} onClick={() => open("delete-expense", e)}>Delete</button>])} />
  </Card></div>;
}
export function Payments({ data, go }) {
  const [query, setQuery] = useState("");
  const invoices = new Map(data.invoices.map(invoice => [invoice.id, invoice]));
  const clients = new Map(data.clients.map(client => [client.id, client]));
  const rows = latest(data.payments).filter(payment => {
    const invoice = invoices.get(payment.invoiceId);
    const client = clients.get(invoice?.clientId);
    return includes(query, payment.reference, invoice?.number, client?.company, client?.name);
  });
  function exportPayments() {
    exportCsv("payments", rows.map(payment => {
      const invoice = invoices.get(payment.invoiceId);
      return { invoice: invoice?.number || payment.invoiceId, client: label(clients.get(invoice?.clientId)),
        date: payment.date, amount: payment.amount, currency: invoice?.currency || data.business.currency,
        method: payment.method, reference: payment.reference };
    }));
  }
  return <Card><div className="split-heading">
    <Field label="Search by payment reference, client or invoice" type="search" value={query} onChange={event => setQuery(event.target.value)} />
    <Button variant="outline" onClick={exportPayments} disabled={!rows.length}><DownloadSimple size={17} />Export CSV</Button>
  </div><Table headers={["Invoice", "Date", "Amount", "Method", "Reference"]} empty="No payments match this view."
    rows={rows.map(p => {
      const i = data.invoices.find(invoice => invoice.id === p.invoiceId);
      return [p.id, i ? <Open action={() => go("invoices/" + i.id)}>{i.number}</Open> : "—", date(p.date),
        money(p.amount, i?.currency || data.business.currency), p.method, p.reference || "—"];
    })} /></Card>;
}


export function Settings({ data, user, open, go, appearance, changeAppearance }) {
  return <div className="workspace-stack">
    <Card><div className="split-heading"><div><h2>Business profile</h2><p className="muted">{data.business.name} · {data.business.currency}</p></div>
      <Button onClick={() => open("business")}><PencilSimple size={17} weight="fill" aria-hidden="true" />Edit business profile</Button></div></Card>
    <Card><h2>Preferences</h2><div className="form-grid"><Field label="Appearance" options={[["light", "Light"], ["dark", "Dark"], ["system", "Match system"]]} value={appearance} onChange={e => changeAppearance(e.target.value)} /></div>
      <div className="actions mt-4"><Button variant="outline" onClick={() => go("reminder-settings")}><BellRinging size={17} weight="fill" aria-hidden="true" />Reminder schedules and templates</Button></div>
    </Card>
    <Card><h2>Account and support</h2><p className="muted">{user.email}</p>
      <div className="actions mt-4">
        <Button variant="outline" onClick={() => go("membership")}><IdentificationCard size={17} weight="fill" aria-hidden="true" />Membership status</Button>
        {user.providerData.some(provider => provider.providerId === "password") && <Button variant="outline" onClick={() => go("change-password")}><Key size={17} weight="fill" aria-hidden="true" />Change password</Button>}
        <Button variant="outline" onClick={() => go("help")}><BookOpen size={17} weight="fill" aria-hidden="true" />Help and legal information</Button>
        <Button variant="outline" onClick={() => go("delete-account")}><Trash size={17} weight="fill" aria-hidden="true" />Delete account</Button>
      </div></Card>
  </div>;
}
