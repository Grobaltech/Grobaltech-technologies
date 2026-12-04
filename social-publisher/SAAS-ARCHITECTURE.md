# Social Media Publisher — Multi-tenant SaaS feature

## Repository and product boundary
The Social Media Publisher remains a feature of the Grobaltech Technologies platform and stays inside the existing `Grobaltech/Grobaltech-technologies` repository under the `social-publisher/` subfolder, alongside other product features such as the school management system. Do not create a separate GitHub repository for it.

The publisher has its own application routes, interface, backend modules, configuration and data model inside that feature folder. It may be independently routed or deployed as a product experience when needed, but it remains part of the Grobaltech platform codebase. The corporate website promotes the feature and links users into its application experience.

## Operating model
1. A visitor submits a customer application. There is no public self-activation.
2. Grobaltech reviews the application and approves, rejects, or requests more information.
3. A super administrator approves with a selected plan; workspace, pending subscription, payment record and hashed owner invitation are provisioned together.
4. The owner accepts the one-time invitation and activates their account. Existing users must authenticate as the invited email.
5. Grobaltech independently verifies payment; a super administrator or billing administrator records confirmation.
6. The workspace and subscription become active for the configured plan duration. Publishing is permitted only while both remain active.
6. Customer users connect only their own social accounts and work inside their own workspace.

## Roles
- Platform: super_admin, support_admin, billing_admin.
- Workspace: owner, admin, editor, publisher, viewer.
- Platform roles never imply membership in a customer's workspace.
- A customer cannot grant platform roles or inspect another workspace.

## Tenant security requirements
- Every customer-owned row carries workspace_id, directly or through a parent relation.
- Every API query for customer data is scoped by the authenticated user's workspace membership.
- Never trust a workspace ID supplied by the browser without checking membership and role.
- Publishing additionally checks workspace status, active paid subscription, plan entitlements, connection ownership, and role.
- Legacy social connections and posts have NULL workspace ownership after migration and must not be exposed to any customer until explicitly assigned by a platform administrator.
- Encrypt provider tokens at rest; never return token ciphertext or access tokens to the browser.
- Audit application decisions, plan changes, payment confirmations, membership changes, account connections, and publishing actions.

## Core entities
Users, platform_roles, customer_applications, workspaces, workspace_members, subscription_plans, subscriptions, subscription_payments, workspace_invitations, auth_sessions, email_action_tokens, platform_audit_events, social_connections, social_posts.

## First internal pilot
Create Grobaltech Technologies as a workspace with account_type=grobaltech_internal. It must still have a named owner, a configured paid plan, a confirmed internal test payment/comped entitlement, and an active subscription record. Do not hard-code an owner email or seed a password. Bootstrap the first platform administrator securely through a one-time deployment secret/command, then create the internal workspace through the admin UI.

## Delivery sequence
1. Schema migration and tenant-aware authentication/authorization.
2. Platform admin: application queue, review, customer provisioning, plans, subscriptions, payment confirmation.
3. Customer onboarding: invitation, password setup, workspace profile.
4. Workspace dashboard: social connections, drafts, publishing, history.
5. Scheduling, media uploads, usage enforcement, billing automation.
6. Meta app review and real customer OAuth/publishing validation.

## Current foundation delivery
The development branch now includes application review, plan creation, super-admin provisioning, owner invitation acceptance/reissue, subscription payment records, manual payment confirmation, and workspace/subscription status in the signed-in identity response. Invitation tokens are hashed in D1 and shown once to the super administrator for secure manual delivery.

## Not yet production-ready
Automated email delivery, automated payment-provider integration and reconciliation, renewals, subscription changes, customer publishing UI, tenant-aware Meta OAuth and provider APIs, scheduling, and live Meta App Review remain release gates. The additive D1 migration has not been applied to production. Keep the Worker on a protected staging environment until schema, API authorization, tenant-isolation and end-to-end tests pass.
