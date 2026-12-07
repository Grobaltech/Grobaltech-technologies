# Business Settings

This folder owns the business settings module for Grobaltech Business Suite.

## Scope

Company profile, branches, fiscal settings, currencies, tax, receipt settings, integrations and preferences.

## Implementation rules

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Scope every read and write to the active tenant and enforce access with database RLS.
- Do not add a separate database, authentication system or Cloudflare Worker.
- Keep shared UI and types in `../shared` only when they are genuinely reusable across modules.
- Build and verify this module independently before connecting its production workflows.
- Keep category-specific behaviour configurable; do not assume every business category uses identical workflows.
