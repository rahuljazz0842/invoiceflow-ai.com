# InvoiceFlow website features

This inventory describes features present in the website source. Availability depends on authentication, account permissions, membership, and configured backend services. AI features are described separately in [AI roadmap](AI_FEATURES.md).

## Public website

- Homepage with product overview, workspace access, Android app download, and feature links.
- Feature overview, Android screenshots, FAQs, and invoicing guides.
- UK landing page with pilot pricing and an email-based demo request.
- Search metadata, crawlable public pages, robots.txt, and a sitemap.

## Account and workspace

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

## Administration and operations

- Permission-controlled admin panel with account management, announcements, audit history, pricing and trial settings.
- Incident overview with source counts, activity, and incident reports.
- Monitoring migrations and reporting code for website, Android, and backend incidents. Telegram alert setup is included in the monitoring migrations.

## Dependencies

Firebase Authentication and Supabase services provide authentication and application data. Email, subscription checkout, administration, incident reporting, and alerts require their corresponding backend functions and configuration. The repository also contains a workspace copy of Android-related code; the independently managed backend and its deployed configuration are not included in this website snapshot.
