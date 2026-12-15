# Business Suite notifications Edge Function

Deploy with Supabase Functions after applying both notification migrations. Configure `RESEND_API_KEY` and `BUSINESS_SUITE_EMAIL_FROM` as function secrets. SMS provider credentials are stored per tenant in `business_suite_sms_settings.credentials`; do not expose them to clients. The function validates the authenticated user against an active Business Suite tenant and its owner/member records before performing operations. Generic SMS gateways must use HTTPS.
