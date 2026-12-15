# Business Suite PayHere Edge Function

Deploy this function with JWT verification disabled because PayHere calls the notification URL server-to-server without a Supabase user JWT:

```sh
supabase functions deploy business-suite-payhere --no-verify-jwt
```

This does not make authenticated checkout actions public: all actions other than the form-encoded PayHere notification callback still require a valid Supabase session and active Business Suite tenant access. The callback validates the configured merchant ID and PayHere MD5 signature, then checks the order's recorded amount and currency before updating its tenant-scoped payment record.

Configure these Supabase Edge Function secrets:

- `PAYHERE_MERCHANT_ID`
- `PAYHERE_MERCHANT_SECRET`
- `PAYHERE_MODE` (`sandbox` or `live`)
- `PAYHERE_NOTIFY_URL` (the deployed function endpoint)

The notification URL must be HTTPS and must point to this function. Keep the merchant secret out of frontend environment variables.

**Important:** The original Smart ERP API accepts a caller-provided amount. The Business Suite conversion preserves that API and records the amount before checkout, but it cannot independently verify an invoice total because the corresponding canonical Business Suite invoice/order schema has not yet been converted. Only call checkout creation from a workflow that has already authorized and verified the amount. The verified callback proves PayHere reported payment for the recorded amount; it does not establish that the recorded amount was the correct invoice amount.
