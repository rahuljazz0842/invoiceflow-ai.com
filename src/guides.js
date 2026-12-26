export const guides = [
  {
    slug: "pdf-invoice-maker",
    title: "How to make a PDF invoice for a client",
    description: "Create an itemized invoice, set a due date and share the PDF with your client from InvoiceFlow.",
    section: "Invoices",
    path: "invoices",
    steps: [
      ["Choose the client and due date", "Open New invoice and select the client. Check the billing details and pick the date you expect payment. The due date helps you find the invoice later if the balance remains unpaid."],
      ["Itemize the work", "Give each product or service its own line. For example, a designer billing for three hours at ₹1,000 per hour can enter a quantity of 3 and a rate of ₹1,000. Review the ₹3,000 subtotal and any adjustments before saving."],
      ["Review and share the PDF", "Open the saved invoice and review the client name, total and due date. Share the PDF with your client. When the money arrives, record the payment against that same invoice to keep the balance current."],
    ],
  },
  {
    slug: "invoice-payment-tracker",
    title: "How to track invoice payments and outstanding balances",
    description: "Record full and partial invoice payments, keep the payment reference and see how much each client still owes.",
    section: "Payments",
    path: "payments",
    steps: [
      ["Match the payment to an invoice", "Use the client name or invoice number to find the right invoice. Compare its balance with the amount you received. A bank deposit may cover only part of the bill."],
      ["Record a partial payment", "Choose Record payment, enter the amount received and select the payment date and method. Add the bank reference if available. On a ₹12,000 invoice, a ₹5,000 payment leaves ₹7,000 outstanding."],
      ["Reconcile the final balance", "When the client pays the rest, reopen the invoice and check its current balance. Use the remaining balance shortcut for the final payment and check the payment history before saving another entry."],
    ],
  },
  {
    slug: "overdue-invoice-reminders",
    title: "How to follow up on overdue invoices",
    description: "Find overdue client invoices, prioritize outstanding balances and review payment reminders before following up.",
    section: "Recovery",
    path: "recovery",
    steps: [
      ["Find invoices that need attention", "Open Recovery to see overdue balances and how long invoices have been outstanding. Use the priority filter to choose which client to contact first."],
      ["Check recent payment activity", "Before sending a reminder, check the invoice for partial payments. If a client has paid ₹8,000 toward a ₹10,000 bill, the reminder should ask for the remaining ₹2,000."],
      ["Review the reminder", "Choose Review reminder for the invoice. A useful follow-up includes the invoice number, original due date and current balance. Check the last reminder and next scheduled date to avoid contacting the client twice."],
    ],
  },
  {
    slug: "freelance-invoicing",
    title: "How to invoice a client for freelance work",
    description: "Create an itemised freelance invoice for hourly or fixed-price work, share a PDF, and track deposits and final payments.",
    section: "Invoices",
    path: "invoices",
    steps: [
      ["Bill for the work you agreed on", "For hourly work, enter hours as the quantity and your hourly fee as the rate. For a fixed-price project, use a quantity of one and enter the agreed project fee. Describe each deliverable so the client can match it to the agreement."],
      ["Set the due date and check the PDF", "Add the client, check your invoice number, and choose the due date agreed with the client. Preview the invoice and confirm the description, currency, and total before sharing the PDF."],
      ["Track deposits and final payments", "If you invoice a project for £500 and receive a £150 deposit against that invoice, record £150 as a payment. The remaining balance is £350. If you bill the deposit as its own invoice, track it separately so you do not count it twice."],
    ],
  },
  {
    slug: "invoice-expense-tracking",
    title: "How to track invoices and business expenses together",
    description: "Keep client invoices, payments and business expenses in one workspace and compare money received with spending.",
    section: "Expenses",
    path: "expenses",
    steps: [
      ["Record expenses as they happen", "Open Expenses and add the amount and date of a purchase. Use a clear description so you can recognise the transaction later, and attach the receipt where available."],
      ["Record money when the client pays", "Open the invoice and record the payment with the amount received and date. If an invoice for £600 is unpaid, it is still an outstanding balance. It does not add £600 to the money you have received."],
      ["Compare the same dates", "Open Analytics and choose a reporting period. Compare recorded payments with expenses for that period. For example, £400 received and £125 spent leaves a £275 difference for those entries."],
    ],
  },
];
