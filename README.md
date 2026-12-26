# InvoiceFlow website

The public homepage introduces the Android closed beta. Open InvoiceFlow goes to the signed-in browser workspace at /app.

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
- The website respects entitlement status. The website currently displays membership information without a checkout. Account deletion links to the existing deletion page.
- Edit src/links.js for the Play testing link, external legal pages and support. The Play closed-beta link requires an eligible Google account.

## Verify with a dedicated account

Sign in on both Android and the web. Create a test client and issue a test invoice, download its PDF, record a partial payment, and add an expense. Refresh both clients. The web and Android invoice balances and client totals should agree, and Analytics should show the payment and expense when their dates are within the reporting period. Preserve the test account's login and keep sample business details out of live customer accounts.

The browser PDF download renders invoice content to PDF. The separate Print invoice action uses the shared Android invoice template. File sharing uses the browser share picker when it supports files and otherwise saves a copy.
