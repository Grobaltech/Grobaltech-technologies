# Business Suite notifications

Converted the 14-file Smart ERP notification source tree into a React/Supabase feature module.

## Converted structure

- `types.ts`: SMS/email requests and results, templates, triggers, logs and usage types.
- `auto-trigger.ts`: delegates event-trigger processing to the trusted Edge Function.
- `email/`: client adapters for email send and logging.
- `sms/`: client adapters for SMS send, connection check and usage.
- `templates/variables.ts`: original variable groups and entity mappings.
- `templates/preview.ts`: client-safe template preview.
- `templates/renderer.ts`: delegates rendering to the Edge Function.
- `email/providers` and `sms/providers`: provider markers/adapters; provider credentials are not shipped to the browser.
- `index.ts`: module exports.

## Supabase work

- `20261215180000_business_suite_notifications.sql`: tenant-scoped templates, SMS settings, delivery logs and usage tables with RLS.
- `20261215181000_business_suite_notification_usage_rpc.sql`: atomic usage counter.
- `supabase/functions/business-suite-notifications/index.ts`: authenticated tenant access checks, Resend email, configured SMS providers, logging, usage, template rendering and event triggers.

## Configuration and limitations

Set Edge Function secrets `RESEND_API_KEY` and `BUSINESS_SUITE_EMAIL_FROM` before email delivery. SMS credentials belong in the tenant's `business_suite_sms_settings.credentials` record and must only be written by an authorized settings workflow. Generic SMS gateways are restricted to HTTPS.

The original Smart ERP renderer queried its Drizzle tenant/customer/vehicle/work-order/appointment/sales/insurance schema. Those source tables are not yet ported into the Business Suite Supabase schema, so the new renderer currently uses explicitly supplied template variables and date/time variables; entity lookups must be added as the corresponding Business Suite modules and canonical table names are established. Template CRUD/settings UI, provider credential management, delivery-status webhooks and provider-specific connection diagnostics remain outstanding.

The migration is committed but not applied. The Edge Function is committed but not deployed, and secrets are not configured. No build or tests were run.
