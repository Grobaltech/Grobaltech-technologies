# PayHere integration

React/Supabase conversion of the original three Smart ERP files: `config.ts`, `hash.ts`, and `index.ts`.

- Preserves sandbox/live checkout, recurring and authorize URLs.
- Preserves checkout parameter names, customer-name splitting, defaults and PayHere status-code mapping.
- Generates order IDs in the Grobaltech Business Suite namespace.
- Moves merchant ID/secret and MD5 signing/verification to the trusted Supabase Edge Function. No Node `crypto` or `process.env` is shipped to the browser.
- Checkout creation and payment status retrieval use tenant-scoped server operations.

PayHere uses MD5 signatures in its documented protocol; this is retained for protocol compatibility, not used as a general-purpose security primitive. The merchant secret must only exist as a Supabase Edge Function secret.

Apply the migration and deploy the Edge Function before using this integration. Configure `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_MODE` and `PAYHERE_NOTIFY_URL` as Edge Function secrets. Configure return/cancel URLs per the calling Business Suite checkout flow.

The original source only supplied checkout construction and signature helpers. This conversion adds a pending-payment ledger and server callback handler so notification signatures can be verified and reconciled. Recurring/preapproval flows are not implemented by the source API and remain outside this conversion. Do not treat browser return/cancel redirects as proof of payment; only a verified PayHere server notification updates payment status.

The migration and function are committed but not applied/deployed. No build or tests were run.
