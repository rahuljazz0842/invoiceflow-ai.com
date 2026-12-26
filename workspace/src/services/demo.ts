import type { Data, Invoice, Business } from "../types";
import { offsetDate, uid } from "../utils/finance";
import { brand } from "../constants/brand";
export const emptyData = (): Data => ({
  business: null,
  clients: [],
  invoices: [],
  payments: [],
  expenses: [],
  templates: [],
  rules: [],
  reminders: [],
  notifications: [],
  activities: [],
});
export const defaultBusiness = (): Business => ({
  id: uid(),
  name: "Rahul Design Co.",
  ownerName: "Rahul",
  type: "Freelancer",
  country: "India",
  currency: brand.defaultCurrency,
  address: "42 Residency Road, Bengaluru, India",
  phone: "+91 98765 43210",
  email: "hello@rahuldesign.example",
  website: "rahuldesign.example",
  prefix: brand.invoicePrefix,
  nextNumber: 1019,
  padding: 4,
  terms: 15,
  tax: 0,
  taxName: "GST",
  taxNumber: "",
  notes: "Thank you for your business.",
  paymentInstructions:
    "Please include the invoice number as your payment reference.",
});
export function createTemplates(businessId: string) {
  return [
    [
      "Friendly reminder",
      "A quick reminder: {{invoice_number}}",
      "Hi {{client_name}},\n\nJust a quick reminder that invoice {{invoice_number}} for {{amount}} is due on {{due_date}}. Please let me know if you need anything from my side.\n\nThank you,\n{{business_name}}",
    ],
    [
      "Due today",
      "{{invoice_number}} is due today",
      "Hi {{client_name}},\n\nYour invoice {{invoice_number}} for {{amount}} is due today. Thank you for arranging payment.\n\n{{business_name}}",
    ],
    [
      "Overdue",
      "Payment follow-up: {{invoice_number}}",
      "Hi {{client_name}},\n\nInvoice {{invoice_number}} has an outstanding balance of {{amount}} and is {{days_overdue}} days overdue. Could you share an expected payment date?\n\nThank you,\n{{business_name}}",
    ],
    [
      "Second reminder",
      "Second reminder: {{invoice_number}}",
      "Hi {{client_name}},\n\nFollowing up on {{invoice_number}}, due {{due_date}}. The remaining {{amount}} is now {{days_overdue}} days overdue. Please confirm when payment will be made.\n\n{{business_name}}",
    ],
    [
      "Final reminder",
      "Action requested: {{invoice_number}}",
      "Hi {{client_name}},\n\nOur records show {{amount}} outstanding on {{invoice_number}}. Please contact us to resolve this balance or discuss a payment arrangement.\n\n{{business_name}}",
    ],
    [
      "Payment received",
      "Thank you — {{invoice_number}}",
      "Hi {{client_name}},\n\nThank you for your payment toward {{invoice_number}}. We appreciate your business. Your remaining balance is {{amount}}.\n\n{{business_name}}",
    ],
  ].map(([name, subject, body]) => ({
    id: uid(),
    businessId,
    name,
    subject,
    body,
  }));
}
export function demoData(): Data {
  const business = defaultBusiness();
  const businessId = business.id;
  const clients = [
    ["TechNova Solutions", "Aarav Mehta", "aarav@technova.example"],
    ["BrightLabs", "Sarah Chen", "sarah@brightlabs.example"],
    ["PixelCraft Studio", "Alex Morgan", "alex@pixelcraft.example"],
    ["Acme Consulting", "Priya Shah", "priya@acme.example"],
    ["Northstar Media", "James Wilson", "james@northstar.example"],
  ].map(([company, name, email]) => ({
    id: uid(),
    businessId,
    company,
    name,
    email,
    phone: "+91 98765 43210",
    address: "Indiranagar, Bengaluru",
    country: "India",
    taxNumber: "",
    notes: "",
  }));
  const specs: [number, number, number, Invoice["status"], string][] = [
    [0, 55000, -12, "Sent", "Product strategy & design"],
    [1, 18500, -5, "Viewed", "Brand identity system"],
    [2, 32000, 4, "Sent", "Website development"],
    [3, 24000, 0, "Sent", "Consulting retainer"],
    [4, 15000, 2, "Sent", "Content production"],
    [0, 48000, 8, "Viewed", "Design system · phase two"],
    [2, 22000, -38, "Sent", "Landing page design"],
    [1, 36000, 12, "Draft", "Growth campaign"],
    [0, 42500, -45, "Sent", "Product discovery"],
    [1, 28000, -35, "Sent", "Brand consultation"],
    [2, 35000, -25, "Sent", "Web experience"],
    [3, 31000, -19, "Sent", "Monthly retainer"],
    [4, 24000, -15, "Sent", "Campaign creative"],
    [0, 24900, -8, "Sent", "UX audit"],
    [2, 29000, -65, "Sent", "Design sprint"],
    [3, 45000, -75, "Sent", "Strategy workshop"],
    [4, 38000, -95, "Sent", "Video production"],
    [1, 32500, -120, "Sent", "Research engagement"],
  ];
  const invoices: Invoice[] = specs.map(
    ([c, amount, d, status, description], idx) => ({
      id: uid(),
      businessId,
      clientId: clients[c].id,
      number: `INV-${1001 + idx}`,
      issueDate: offsetDate(d - 15),
      dueDate: offsetDate(d),
      currency: business.currency,
      po: "",
      items: [{ id: uid(), description, quantity: 1, rate: amount, tax: 0 }],
      discountType: "fixed",
      discount: 0,
      notes: business.notes,
      terms: "Payment due within 15 days.",
      status,
    }),
  );
  const payments = invoices
    .filter((_, i) => i >= 8)
    .map((i, idx) => ({
      id: uid(),
      businessId,
      invoiceId: i.id,
      amount: i.items[0].rate,
      date: offsetDate(specs[idx + 8][2] - 2),
      method: "Bank Transfer" as const,
      reference: `TXN-${8401 + idx}`,
    }));
  payments.push({
    id: uid(),
    businessId,
    invoiceId: invoices[0].id,
    amount: 20000,
    date: offsetDate(-3),
    method: "Bank Transfer",
    reference: "TXN-8420",
  });
  return {
    business,
    clients,
    invoices,
    payments,
    expenses: [
      ["Figma Professional", "Software", 1500, -2, "Figma"],
      ["Workspace membership", "Office", 8500, -8, "WeWork"],
      ["Campaign promotion", "Marketing", 6200, -12, "Google"],
      ["Cloud hosting", "Software", 2400, -17, "Vercel"],
      ["Client workshop travel", "Travel", 3800, -23, "IndiGo"],
      ["Design contractor", "Contractors", 16000, -38, "Studio Collective"],
    ].map(([title, category, amount, d, vendor]) => ({
      id: uid(),
      businessId,
      title: String(title),
      category: String(category),
      amount: Number(amount),
      date: offsetDate(Number(d)),
      vendor: String(vendor),
      method: "Bank Transfer",
      description: "",
    })),
    templates: createTemplates(businessId),
    rules: [-3, 0, 3, 7, 15, 30].map((days) => ({
      id: uid(),
      businessId,
      days,
      enabled: days <= 7,
    })),
    reminders: [],
    notifications: [
      {
        id: uid(),
        businessId,
        title: "Payment received",
        description: "TechNova Solutions paid their UX audit invoice.",
        date: offsetDate(-1),
        read: false,
      },
      {
        id: uid(),
        businessId,
        title: "An invoice needs your attention",
        description:
          "PixelCraft Studio has an invoice more than 30 days overdue.",
        date: offsetDate(0),
        read: false,
      },
    ],
    activities: [
      {
        id: uid(),
        businessId,
        invoiceId: invoices[13].id,
        title: "Payment received from TechNova Solutions",
        date: offsetDate(-1),
      },
      {
        id: uid(),
        businessId,
        invoiceId: invoices[4].id,
        title: "Invoice INV-1005 sent to Northstar Media",
        date: offsetDate(-2),
      },
      {
        id: uid(),
        businessId,
        invoiceId: invoices[1].id,
        title: "BrightLabs viewed INV-1002",
        date: offsetDate(-3),
      },
    ],
  };
}
