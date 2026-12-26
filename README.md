# InvoiceFlow website

**Live website:** [www.invoiceflowx.com](https://www.invoiceflowx.com/)

InvoiceFlow includes a public website and a signed-in browser workspace at /app. See [current features](FEATURES.md) and the [proposed AI roadmap](AI_FEATURES.md).

## Current website featuresThis inventory describes features present in the website source. Availability depends on authentication, account permissions, membership, and configured backend services. AI features are described separately in [AI roadmap](AI_FEATURES.md).

### Public website

- Homepage with product overview, workspace access, Android app download, and feature links.
- Feature overview, Android screenshots, FAQs, and invoicing guides.
- UK landing page with pilot pricing and an email-based demo request.
- Search metadata, crawlable public pages, robots.txt, and a sitemap.

### Account and workspace

- Firebase email/password and Google sign-in, email verification, and password reset.
- Business setup, profile editing, currency settings, appearance preferences, password change, and account deletion.
- Dashboard with revenue received, outstanding and overdue balances, collection health, trends, invoice status, and top clients.
- Invoices with line items, client and date details, status and activity, PDF download, printing, sharing, and email actions.
- Client records with contact details, invoice history, payment history, and payment insights.
- Payment records, including partial payments, remaining balances, dates, payment methods, and references.
- Expenses with categories, totals, and category breakdowns.
- Recovery view for overdue balances, invoice priority, reminder review, reminder schedules, and message templates.
- Analytics for revenue, expenses, invoice status, client activity, and payment insights.
- Workspace search, activity notifications, and announcements.
- CSV exports for invoices, clients, payments, and expenses.
- Membership status and plan checkout using the configured subscription backend.
- Help articles, legal information, and a contact support form.

### Administration and operations

- Permission-controlled admin panel with account management, announcements, audit history, pricing and trial settings.
- Incident overview with source counts, activity, and incident reports.
- Monitoring migrations and reporting code for website, Android, and backend incidents. Telegram alert setup is included in the monitoring migrations.

### Dependencies

Firebase Authentication and Supabase services provide authentication and application data. Email, subscription checkout, administration, incident reporting, and alerts require their corresponding backend functions and configuration. The repository also contains a workspace copy of Android-related code; the independently managed backend and its deployed configuration are not included in this website snapshot.

## Planned AI featuresStatus: **proposed**. These features are ideas for future development and are not implemented by this roadmap.

### Phase 1 — Drafts that save time

1. **Natural-language invoice draft.** A customer describes the client, work, amount, currency, and due date. Populate an editable draft and request missing information. Calculate totals using the existing invoice logic. Save or send only after the customer confirms.
2. **Payment reminder drafting.** Generate an editable message using the invoice number, due date, currency, and current outstanding balance. The customer reviews the recipient and message before sending.

Measure how many drafts are created, corrected, approved, and used again. Review a representative set of failures before expanding.

### Phase 2 — Help and business answers

3. **Product help chat.** Retrieve relevant InvoiceFlow help documents and answer with links to sources. Provide a support handoff when the answer is unavailable.
4. **Ask about your business.** Answer read-only questions such as “Which invoices are overdue?” using authorised backend queries. Link answers to the underlying records and show the reporting period and currency.
5. **Weekly summary.** Summarise recorded payments, overdue balances, and expenses for a selected period. Use the existing calculations and show the source records.

### Phase 3 — Reduce data entry and mistakes

6. **Receipt-to-expense draft.** Extract merchant, date, amount, currency, and suggested category from an uploaded receipt. Highlight uncertain fields for review.
7. **Invoice review.** Flag potentially missing details, unusual amounts, and possible duplicates before a customer sends an invoice. Explain each suggestion and allow it to be dismissed.

### Later research

8. **Late-payment risk and cash-flow forecasting.** Explore predictions only after collecting enough suitable historical data. Compare against simple baselines and evaluate accuracy across customers and time periods.

### Implementation principles

- Support a self-hosted model through a server-side inference service. Keep model credentials server-side and assess operating costs.
- Verify each signed-in user's identity and enforce access to only their own records in backend queries.
- Ground financial answers in authorised records, show dates and currency, and use deterministic application code for calculations.
- Require user review before sending messages or changing financial records.
- Build an evaluation set from representative support questions and anonymised examples. Measure answer quality, latency, failures, and cost before rollout.
- Define retention and access rules for uploaded documents, prompts, and model outputs before handling customer data.

## Run locally

Use Node.js 22 or newer.

```sh
npm install
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Open http://127.0.0.1:4173/. Configure the deployed host to serve index.html for /app and its nested routes. Vite preview handles these routes locally.

## Services

- Copy .env.example to .env.local and use the client configuration from the Android app's Firebase and Supabase projects. The existing checkout can use the local configuration under workspace/.env.local when the root file is absent.
- Enable Google and email/password in Firebase Authentication and authorize the web origin for pop-up sign-in and email action links. Workspace access requires a verified identity. The existing Supabase Firebase integration, account provisioning, RPCs and row-level access rules must be active.
- Email delivery requires the Android project's send-invoice function and its server-side email integration. Private keys and service credentials belong on the server.
- The website respects entitlement status and uses configured subscription services for membership checkout and account deletion.
- Edit src/links.js for the Google Play listing, external legal pages, and support.

## Verify with a dedicated account

Sign in on both Android and the web. Create a test client and issue a test invoice, download its PDF, record a partial payment, and add an expense. Refresh both clients. The web and Android invoice balances and client totals should agree, and Analytics should show the payment and expense when their dates are within the reporting period. Preserve the test account's login and keep sample business details out of live customer accounts.

The browser PDF download renders invoice content to PDF. The separate Print invoice action uses the shared Android invoice template. File sharing uses the browser share picker when it supports files and otherwise saves a copy.



