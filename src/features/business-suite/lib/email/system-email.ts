import { supabase } from '../../../../lib/supabase'

export interface SystemEmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getAppName(): string {
  return import.meta.env.VITE_APP_NAME || 'Grobaltech Business Suite'
}

async function invokeEmail(payload: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('platform-send-email', { body: payload })
  if (error) throw new Error(error.message || 'Unable to send email.')
  if (!data?.success) throw new Error(data?.error || 'Email delivery failed.')
  return data as { success: true; messageId?: string }
}

/**
 * Sends a system email through the trusted platform Edge Function.
 * The Edge Function restricts this action to active Grobaltech platform admins.
 */
export async function sendSystemEmail(options: SystemEmailOptions) {
  return invokeEmail({ kind: 'system', ...options })
}

/**
 * Sends a Business Suite workspace invitation.
 * The server verifies the caller's active tenant membership and invitation role.
 */
export async function sendStaffInviteEmail(options: {
  email: string
  inviterName: string
  companyName: string
  role: string
  inviteUrl: string
  tenantId: string
}) {
  const appName = getAppName()
  const { email, inviterName, companyName, role, inviteUrl, tenantId } = options
  const safeInviter = escapeHtml(inviterName)
  const safeCompany = escapeHtml(companyName)
  const safeRole = escapeHtml(role)
  const safeAppName = escapeHtml(appName)
  const safeUrl = escapeHtml(inviteUrl)

  return invokeEmail({
    kind: 'staff_invite',
    tenantId,
    inviteUrl,
    to: email,
    subject: `You've been invited to join ${companyName} - ${appName}`,
    text: `Hi there,\n\n${inviterName} has invited you to join ${companyName} as a ${role} on ${appName}.\n\nAccept your invitation here: ${inviteUrl}\n\nThis invitation expires in 7 days.\n\nIf you didn't expect this invite, you can safely ignore this email.\n\n- ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#fff">
        <div style="background:#1e40af;padding:32px 24px;text-align:center;border-radius:12px 12px 0 0">
          <h1 style="color:#fff;font-size:24px;margin:0">${safeAppName}</h1>
        </div>
        <div style="padding:40px 32px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 12px 12px">
          <p style="color:#334155;font-size:16px">Hi there,</p>
          <p style="color:#64748b;font-size:15px"><strong>${safeInviter}</strong> has invited you to join <strong>${safeCompany}</strong> as <strong>${safeRole}</strong>.</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px;margin:24px 0">
            <strong>${safeCompany}</strong><br/><span style="color:#64748b">Role: ${safeRole}</span>
          </div>
          <p style="text-align:center;margin:28px 0"><a href="${safeUrl}" style="display:inline-block;background:#1e40af;color:#fff;padding:14px 36px;border-radius:10px;text-decoration:none;font-weight:600">Accept Invitation</a></p>
          <p style="text-align:center;color:#92400e;background:#fef3c7;padding:8px;border-radius:20px">Expires in 7 days</p>
          <hr style="border:0;border-top:1px solid #e2e8f0;margin:24px 0"/>
          <p style="color:#94a3b8;font-size:13px">If you didn't expect this invitation, you can safely ignore this email.</p>
        </div>
        <p style="text-align:center;color:#94a3b8;font-size:12px">© ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
      </div>
    `,
  })
}

/**
 * Custom OTP delivery is intentionally not exposed from the browser.
 * Use Supabase Auth signInWithOtp/verifyOtp so codes are generated, stored,
 * rate-limited and verified by the authentication service.
 */
export async function sendOtpEmail(_email: string, _otp: string): Promise<never> {
  throw new Error('Custom OTP email delivery is disabled. Use Supabase Auth signInWithOtp() and verifyOtp().')
}
