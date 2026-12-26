import type { Data, Invoice } from "../types";
import {
  balance,
  date,
  lineNet,
  money,
  paid,
  round,
  summary,
  taxBreakdown,
} from "./finance";
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function invoiceHTML(i: Invoice, data: Data) {
  const b = data.business!;
  const client = data.clients.find((c) => c.id === i.clientId)!;
  const sum = summary(i);
  const fmt = (n: number) => escape(money(n, i.currency));
  const title = escape((i.docType || "Invoice").toUpperCase());
  const showHsn = i.items.some((item) => item.hsn);
  const showDiscount = i.items.some((item) => item.discount);
  const taxRows = taxBreakdown(i, b.taxName || "Tax");
  const instructions = i.paymentInstructions ?? b.paymentInstructions;
  const rows: [string, number, boolean?][] = [
    ["Subtotal", sum.subtotal],
    ...(sum.discount
      ? ([["Discount", -sum.discount]] as [string, number][])
      : []),
    ...(taxRows.length
      ? taxRows.map((r): [string, number] => [r.label, r.amount])
      : ([[b.taxName || "Tax", 0]] as [string, number][])),
    ...(i.charges ?? [])
      .filter((c) => c.amount > 0)
      .map((c): [string, number] => [c.label, c.amount]),
    ...(sum.roundOff
      ? ([["Round off", sum.roundOff]] as [string, number][])
      : []),
    ["Total", sum.total],
    ["Amount paid", paid(i, data.payments)],
    ["Balance due", balance(i, data.payments), true],
  ];
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(i.number)}</title><style>@page{margin:40px}body{font:13px -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#172033;line-height:1.6;padding:12px}h1{font-size:30px;margin:0;color:#245C46}h2{font-size:17px;margin:0}.top{display:flex;justify-content:space-between;margin-bottom:40px}.muted{color:#667085}.small{font-size:11px}.grid{display:flex;justify-content:space-between;margin:25px 0}table{width:100%;border-collapse:collapse;margin:28px 0}th{text-align:left;background:#f5f5fa;font-size:11px;color:#667085;text-transform:uppercase;padding:12px}td{padding:14px 12px;border-bottom:1px solid #e5e7eb;vertical-align:top}.right{text-align:right}.summary{width:45%;margin-left:auto}.summary div{display:flex;justify-content:space-between;padding:7px 0}.total{font-size:19px;font-weight:700;border-top:2px solid #245C46}.subject{font-size:15px;font-weight:600;margin:0 0 6px}.notes{margin-top:40px;border-top:1px solid #e5e7eb;padding-top:20px;white-space:pre-wrap}img{max-width:130px;max-height:60px;margin-bottom:10px}</style></head><body><div class="top"><div>${b.logo?.startsWith("data:image/") ? `<img src="${escape(b.logo)}" alt="Business logo"/>` : ""}<h2>${escape(b.name)}</h2><div class="muted">${escape(b.address)}<br>${escape(b.email)}<br>${escape(b.phone)}${b.taxNumber ? `<br>${escape(b.taxName)}: ${escape(b.taxNumber)}` : ""}</div></div><div class="right"><h1>${title}</h1><b>${escape(i.number)}</b></div></div>${i.subject ? `<p class="subject">${escape(i.subject)}</p>` : ""}<div class="grid"><div><div class="muted">BILL TO</div><h2>${escape(client.company)}</h2>${escape(client.name)}<br>${escape(client.address)}<br>${escape(client.email)}${client.taxNumber ? `<br>Tax ID: ${escape(client.taxNumber)}` : ""}</div><div class="right">Issue date: ${date(i.issueDate)}<br>Due date: ${date(i.dueDate)}<br>Currency: ${i.currency}${i.po ? `<br>PO: ${escape(i.po)}` : ""}</div></div><table><thead><tr><th>Description</th><th class="right">Qty</th><th class="right">Rate</th>${showDiscount ? '<th class="right">Disc</th>' : ""}<th class="right">Tax</th><th class="right">Amount</th></tr></thead><tbody>${i.items.map((item) => `<tr><td>${escape(item.description)}${showHsn && item.hsn ? `<div class="muted small">HSN/SAC: ${escape(item.hsn)}</div>` : ""}</td><td class="right">${item.quantity}${item.unit ? ` ${escape(item.unit)}` : ""}</td><td class="right">${fmt(item.rate)}</td>${showDiscount ? `<td class="right">${item.discount ? `${item.discount}%` : ""}</td>` : ""}<td class="right">${item.tax}%</td><td class="right">${fmt(round(lineNet(item)))}</td></tr>`).join("")}</tbody></table><div class="summary">${rows
    .map(
      ([l, v, strong]) =>
        `<div class="${strong ? "total" : ""}"><span>${escape(l)}</span><span>${fmt(v)}</span></div>`,
    )
    .join(
      "",
    )}</div><div class="notes"><b>Payment instructions</b><br>${escape(instructions)}<br><br>${escape(i.terms)}<br>${escape(i.notes)}</div></body></html>`;
}
