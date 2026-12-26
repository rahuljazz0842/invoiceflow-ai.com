# InvoiceFlow AI feature roadmap

Status: **proposed**. These features are ideas for future development and are not implemented by this roadmap.

## Phase 1 — Drafts that save time

1. **Natural-language invoice draft.** A customer describes the client, work, amount, currency, and due date. Populate an editable draft and request missing information. Calculate totals using the existing invoice logic. Save or send only after the customer confirms.
2. **Payment reminder drafting.** Generate an editable message using the invoice number, due date, currency, and current outstanding balance. The customer reviews the recipient and message before sending.

Measure how many drafts are created, corrected, approved, and used again. Review a representative set of failures before expanding.

## Phase 2 — Help and business answers

3. **Product help chat.** Retrieve relevant InvoiceFlow help documents and answer with links to sources. Provide a support handoff when the answer is unavailable.
4. **Ask about your business.** Answer read-only questions such as “Which invoices are overdue?” using authorised backend queries. Link answers to the underlying records and show the reporting period and currency.
5. **Weekly summary.** Summarise recorded payments, overdue balances, and expenses for a selected period. Use the existing calculations and show the source records.

## Phase 3 — Reduce data entry and mistakes

6. **Receipt-to-expense draft.** Extract merchant, date, amount, currency, and suggested category from an uploaded receipt. Highlight uncertain fields for review.
7. **Invoice review.** Flag potentially missing details, unusual amounts, and possible duplicates before a customer sends an invoice. Explain each suggestion and allow it to be dismissed.

## Later research

8. **Late-payment risk and cash-flow forecasting.** Explore predictions only after collecting enough suitable historical data. Compare against simple baselines and evaluate accuracy across customers and time periods.

## Implementation principles

- Support a self-hosted model through a server-side inference service. Keep model credentials server-side and assess operating costs.
- Verify each signed-in user's identity and enforce access to only their own records in backend queries.
- Ground financial answers in authorised records, show dates and currency, and use deterministic application code for calculations.
- Require user review before sending messages or changing financial records.
- Build an evaluation set from representative support questions and anonymised examples. Measure answer quality, latency, failures, and cost before rollout.
- Define retention and access rules for uploaded documents, prompts, and model outputs before handling customer data.
