# Team Management

This module provides the team administration foundation for Grobaltech Business Suite.

## Scope

- Tenant member directory and membership status.
- Staff invitations, acceptance, expiry and revocation.
- Workspace roles and permission catalogue.
- Tenant-wide and branch-scoped access assignments.
- Role changes, suspension and removal safeguards.
- Auditability for sensitive membership actions.

## Structure

- `types/`: member, invitation, role, access-scope and filter contracts.
- `config/`: initial role capability catalogue and status labels.
- `components/`: member directory, invitation, role and access panels.
- `pages/`: workspace team page.
- `index.ts`: public exports.

## Roles

The initial role catalogue reflects the Business Suite membership role vocabulary: owner, admin, manager, supervisor, cashier, inventory manager and accountant. These are capability definitions only. Actual permission enforcement must be implemented in trusted services and database policies; hiding a button in the interface is not access control.

## Security requirements

- Reuse the existing Grobaltech Supabase project, authentication and tenant architecture.
- Membership rows must be tenant-scoped and protected by RLS.
- A member must only access assigned branches and permitted module data.
- Only authorised owners/admins should manage invitations and staff roles.
- Invitations must expire, be revocable, and bind to the intended verified account.
- Prevent ordinary staff actions from removing or demoting the workspace owner.
- Audit invitations, role changes, branch assignments, suspensions and removals.
- Do not expose invitation tokens or sensitive identity data in logs or public URLs.

## Current status

The UI, types and initial role catalogue are implemented. Member queries, invitation delivery/acceptance, role mutation and branch assignment are not connected. All team actions remain disabled until the membership schema, RLS, server-side permission checks and identity verification are reviewed and tested.

No separate database, D1 database, authentication system or Cloudflare Worker is introduced.
