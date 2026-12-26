import { links } from "../links";
import { requireSupabase } from "./lib/supabase";
import { balance, date, lineNet, money, paid, summary, taxBreakdown } from "./utils/finance";
import { invoiceHTML } from "./utils/invoiceHTML";

export function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function printInvoice(invoice, data) {
  const preview = window.open("", "_blank");
  if (!preview) throw new Error("Allow popups to open the print preview.");
  preview.opener = null;
  preview.document.write(invoiceHTML(invoice, data));
  preview.document.close();
  preview.focus();
  preview.print();
}

export async function emailInvoice(invoice, draft) {
  const { error, data } = await requireSupabase().functions.invoke(links.emailFunction, {
    body: { invoiceId: invoice.id, recipient: draft.recipient, subject: draft.subject, message: draft.message },
  });
  if (error || data?.sent !== true) throw new Error("Email delivery could not be confirmed. You can download the invoice and email it directly.");
}

export function invoiceFile(invoice, data) {
  const { business, clients, payments } = data;
  const client = clients.find(c => c.id === invoice.clientId);
  const cash = amount => money(amount, invoice.currency);
  const total = summary(invoice);
  const lines = [
    [business.name, true], [business.address], [[business.email, business.phone].filter(Boolean).join("   ")],
    [business.taxNumber && `${business.taxName || "Tax"} ID: ${business.taxNumber}`], [""],
    [`${invoice.docType || "Invoice"} ${invoice.number}`, true], [invoice.subject], [invoice.po && `Purchase order: ${invoice.po}`],
    [`Issued ${date(invoice.issueDate)}     Due ${date(invoice.dueDate)}     ${invoice.currency}`], [""],
    ["Bill to", true], [client?.company], [client?.name], [client?.address], [client?.email], [client?.taxNumber && `Tax ID: ${client.taxNumber}`], [""],
    ...invoice.items.flatMap(item => [[item.description, true], [
      [`${item.quantity} ${item.unit || ""} × ${cash(item.rate)} = ${cash(lineNet(item))}`,
        item.discount && `Discount ${item.discount}%`, item.tax && `Tax ${item.tax}%`, item.hsn && `HSN / SAC ${item.hsn}`].filter(Boolean).join("   ·   "),
    ]]),
    [""], [`Subtotal: ${cash(total.subtotal)}`], [total.discount ? `Discount: −${cash(total.discount)}` : undefined],
    ...taxBreakdown(invoice, business.taxName).map(row => [`${row.label}: ${cash(row.amount)}`]),
    ...(invoice.charges || []).map(row => [`${row.label}: ${cash(row.amount)}`]),
    [total.roundOff ? `Rounding: ${cash(total.roundOff)}` : undefined], [`Total: ${cash(total.total)}`, true], [`Paid: ${cash(paid(invoice, payments))}`],
    [`Balance due: ${cash(balance(invoice, payments))}`, true], [""],
    [invoice.notes], [invoice.terms], [invoice.paymentInstructions ?? business.paymentInstructions],
  ];
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("PDF rendering is unavailable in this browser.");
  const pages = [];
  let y;
  function newPage() {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#154534";
    ctx.fillRect(0, 0, canvas.width, 18);
    y = 94;
  }
  function write(text, strong) {
    if (y > 1650) {
      pages.push(canvas.toDataURL("image/jpeg", 0.92));
      newPage();
    }
    ctx.font = `${strong ? 700 : 400} ${strong ? 33 : 27}px Inter, Arial, sans-serif`;
    ctx.fillStyle = "#153629";
    ctx.fillText(text, 84, y);
    y += strong ? 47 : 37;
  }
  newPage();
  for (const [text, strong] of lines) {
    if (typeof text !== "string") continue;
    for (const paragraph of text.split("\n")) {
      ctx.font = `${strong ? 700 : 400} ${strong ? 33 : 27}px Inter, Arial, sans-serif`;
      const words = paragraph.split(/\s+/);
      let current = "";
      for (const word of words) {
        const next = current ? current + " " + word : word;
        if (current && ctx.measureText(next).width > 1072) {
          write(current, strong);
          current = word;
        } else current = next;
      }
      write(current, strong);
    }
  }
  pages.push(canvas.toDataURL("image/jpeg", 0.92));
  return new File(pdfPages(pages), invoice.number.replace(/[^a-z0-9._-]/gi, "_") + ".pdf", { type: "application/pdf" });
}

function pdfPages(images) {
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [0];
  let length = 0;
  function append(part) {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  }
  function object(id, ...content) {
    offsets[id] = length;
    append(`${id} 0 obj\n`);
    content.forEach(append);
    append("\nendobj\n");
  }
  append("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  images.forEach((image, index) => {
    const id = 3 + index * 3;
    const jpeg = Uint8Array.from(atob(image.split(",")[1]), character => character.charCodeAt(0));
    const draw = "q 595 0 0 842 0 0 cm /InvoicePage Do Q\n";
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /InvoicePage ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`);
    object(id + 1, `<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
    object(id + 2, `<< /Length ${draw.length} >>\nstream\n${draw}endstream`);
  });
  const index = length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  offsets.slice(1).forEach(offset => append(`${String(offset).padStart(10, "0")} 00000 n \n`));
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${index}\n%%EOF\n`);
  return parts;
}

export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  downloadFile(file);
}

