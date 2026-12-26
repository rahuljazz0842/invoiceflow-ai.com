export const privacySections = [
  {
    title: "Gumroad purchase activation",
    text: "If you activate a Gumroad purchase, InvoiceFlow verifies its product, purchase email, sale identifier, membership status and licence with Gumroad. Your verified account email must match. We store the purchase identifiers, a licence hash, an encrypted licence key and verification/access timestamps to link access to one account and recheck membership. Keys are not included in app logs or returned by the membership API. These linked records are deleted with your InvoiceFlow identity; Gumroad retains its own purchase records. Manage Gumroad renewals through your Gumroad receipt; InvoiceFlow account deletion does not cancel them.",
  },
  {
    title: "About this policy",
    text: "Effective 1 November 2026. This policy explains how InvoiceFlow handles information when you use the app and its support pages. For privacy or deletion requests, contact flamiva@everstoneenterprises.co.in.",
  },
  {
    title: "Information you provide",
    text: "Account information includes your email address, account name and authentication identifier. Workspace records may include business names, addresses, contact information, tax details, client contact details, invoices, payment records, expenses, notes and business logos. You choose the business records you enter and must have permission to use other people's information.",
  },
  {
    title: "How information is used",
    text: "We use information to authenticate your account, verify your email, store and display your workspace, generate exports you request, track trial and subscription access, respond to support requests and protect the service. We do not sell your personal information or use your invoice records for targeted advertising.",
  },
  {
    title: "Service providers",
    text: "Firebase Authentication processes account credentials and email verification. Supabase hosts workspace records, server functions and uploaded business assets. Razorpay processes subscription and pay-once payments, payment authentication, refunds and eligible international card payments. We send the checkout contact details you provide to Razorpay; full card details are entered in its checkout, not stored by InvoiceFlow. Public policy pages are hosted through Sites and Cloudflare. Providers may process technical logs and information in countries outside your own under their service terms and security practices.",
  },
  {
    title: "Payments and device access",
    text: "InvoiceFlow does not store full payment-card numbers or bank login credentials. Payment entries you record in invoices are business records and do not prove that a bank payment settled. Access to photos or documents is used only when you choose a logo, select a file, export or share a document. Email or sharing applications receive the content you choose to send.",
  },
  {
    title: "Local storage and security",
    text: "Native authentication sessions use secure device storage. Preferences and demo records may be stored locally; workspace records may be held temporarily in app memory. We use authenticated access and account ownership controls to protect cloud records. No internet service can guarantee absolute security. Keep your device and account credentials secure.",
  },
  {
    title: "Retention and deletion",
    text: "Cloud account and workspace records are retained while your account is active. You can initiate permanent deletion in Settings → Delete account or request it using the public deletion page or support email. When deletion completes, the live Firebase account, owned workspaces, business assets, trial/subscription profile and identity mapping are removed. A temporary deletion-job identifier is retained while cleanup is pending so failed requests can be retried. A hashed identifier blocks still-valid old sign-in tokens for 65 minutes; expired hashes are cleared during later account-registration activity. Support correspondence and security logs may be retained as needed to resolve requests, protect the service or satisfy legal obligations.",
  },
  {
    title: "Copies and provider records",
    text: "Exports and messages already saved or shared outside InvoiceFlow are not removed by account deletion. Infrastructure backups may remain until their providers rotate or expire them; they are not immediately rewritten. Razorpay and other payment providers may retain transaction information for billing, fraud prevention and legal requirements. Deleting your account cancels linked Razorpay recurring subscriptions during cleanup. Pay-once purchases do not renew automatically. Deletion does not automatically refund earlier payments.",
  },
  {
    title: "Your choices and changes",
    text: "You can correct workspace information in the app, export available records, request access or correction through support, and request deletion without an active paid subscription. We may verify account ownership before responding to a request made by email. InvoiceFlow is intended for business use and is not directed to children. Material policy changes will be communicated through the app or account contact details where required.",
  },
];
export const publicLegalUrl =
  "https://invoiceflow-support-rahul.rahul-kumar996854.chatgpt.site";
