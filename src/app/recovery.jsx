import { Stats } from "./Stats";
import { useState } from "react";
import { format, startOfMonth } from "date-fns";
import { Button } from "../components/ui/button";
import { Card, Field, Table } from "../components/ui/workspace";
import { saveEntity } from "./services/repository";
import { balance, collectible, date, daysLate, money, recoveryBucket, reminderDate, todayISO } from "./utils/finance";

const priorities = ["All", "Due soon", "Due today", "Recently overdue", "High priority", "Critical"];

export function Recovery({ data, go, open }) {
  const [priority, setPriority] = useState("All");
  const currency = data.business.currency;
  const invoices = data.invoices.filter(i => i.currency === currency && collectible(i));
  const openInvoices = invoices.filter(i => balance(i, data.payments) > 0);
  const overdue = openInvoices.filter(i => daysLate(i) > 0);
  const overdueTotal = overdue.reduce((sum, i) => sum + balance(i, data.payments), 0);
  const lateDays = overdue.length ? Math.round(overdue.reduce((sum, i) => sum + daysLate(i), 0) / overdue.length) : 0;
  const start = format(startOfMonth(new Date()), "yyyy-MM-dd");
  const recovered = data.payments.filter(p => p.date >= start && invoices.some(i => i.id === p.invoiceId && p.date > i.dueDate)).reduce((sum, p) => sum + p.amount, 0);
  const today = todayISO();
  const rows = openInvoices.filter(i => recoveryBucket(i) && (priority === "All" || recoveryBucket(i) === priority)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const lastReminder = id => data.reminders.filter(r => r.invoiceId === id).map(r => r.date).sort().at(-1);
  return <div className="workspace-stack">
    <Stats values={[["Total overdue", money(overdueTotal, currency)], ["Invoices overdue", overdue.length],
      ["Average days overdue", lateDays + " days"], ["Recovered this month", money(recovered, currency)]]} />
    <Card><div className="split-heading"><Field label="Recovery priority" options={priorities} value={priority} onChange={event => setPriority(event.target.value)} /><Button variant="outline" onClick={() => go("reminder-settings")}>Reminder settings</Button></div>
      <Table headers={["Invoice", "Priority", "Balance", "Last reminder", "Next scheduled", "Action"]} empty="No invoices need follow-up in this group."
        rows={rows.map(i => {
          const last = lastReminder(i.id);
          const next = data.rules.filter(rule => rule.enabled).map(rule => reminderDate(i.dueDate, rule.days)).sort().find(day => day >= today && (!last || day > last));
          return [i.id, <button className="text-action" onClick={() => go("invoices/" + i.id)}>{i.number}</button>, recoveryBucket(i), money(balance(i, data.payments), i.currency),
            last ? date(last) : "—", next ? date(next) : "—", <Button variant="outline" onClick={() => open("email", i, true)}>Review reminder</Button>];
        })} />
    </Card>
  </div>;
}

export function ReminderSettings({ data, open, act, busy }) {
  return <div className="workspace-stack">
    <Card><h2>Reminder schedule</h2><p className="muted mt-2">Set follow-up dates relative to each invoice’s due date.</p>
      <ul className="rules">{[...data.rules].sort((a, b) => a.days - b.days).map(rule => <li key={rule.id}><label className="check-field">
        <input type="checkbox" checked={rule.enabled} disabled={busy} onChange={event => act(() => saveEntity("rules", { ...rule, enabled: event.target.checked }), "Reminder rule saved.")} />
        {rule.days < 0 ? `${Math.abs(rule.days)} days before due` : rule.days === 0 ? "On the due date" : `${rule.days} days after due`}
      </label></li>)}</ul>
    </Card>
    <Card><h2>Message templates</h2><p className="muted mt-2">Templates can include variables such as {"{{invoice_number}}"}, {"{{client_name}}"} and {"{{amount}}"}.</p>
      <Table headers={["Template", "Subject", "Action"]} empty="No message templates yet." rows={data.templates.map(template => [
        template.id, template.name, template.subject, <Button variant="outline" onClick={() => open("template", template)}>Edit</Button>,
      ])} />
    </Card>
  </div>;
}
