# Business Suite email

Converted from `ravindu2012/retail-smart-erp/src/lib/email/system-email.ts`.

- `sendStaffInviteEmail` preserves the staff invitation workflow and HTML/text email content, but sends through the trusted platform Edge Function.
- `sendSystemEmail` delegates system mail to the same server-side transport. The Edge Function restricts it to active platform administrators.
- `sendOtpEmail` is retained as a compatibility export but deliberately rejects custom OTP delivery. Browser code must use Supabase Auth `signInWithOtp` / `verifyOtp`; client-generated OTPs must not be emailed as authentication codes.

Resend credentials are held only in the Supabase Edge Function secret `RESEND_API_KEY`. Configure `SYSTEM_EMAIL_FROM` and `SYSTEM_EMAIL_NAME` there as well. The sender must use a verified Grobaltech domain, not the original Retail Smart ERP domain.

The original sender was a server-only Next.js module. Its direct Resend API call and `process.env` access have been replaced by a Supabase Edge Function invocation for the React client.
