# Business Suite shared foundation

This folder contains reusable Business Suite contracts and services used by operational modules. It must remain scoped to Business Suite and must not import or depend on other Grobaltech feature implementations.

## Responsibilities

- `types/`: workspace, membership, role and capability contracts.
- `services/`: Supabase-backed workspace and membership access. All queries use the existing central Supabase client.
- `hooks/`: React hooks that expose shared workspace state to feature pages.
- `config/`: module registration and presentation-level capability mapping.
- `components/`: reusable workspace headers, selectors, category labels and async states.

## Access and security

- Grobaltech authentication remains the single authentication system.
- Workspace ownership is resolved through `grobaltech_tenants` with `feature_key = 'business_suite'`.
- Staff access is represented by `business_suite_members` and is available after the Business Suite membership migration is applied.
- Capability helpers are for interface visibility only. Supabase RLS and trusted database functions must enforce every protected read and write.
- Do not treat a tenant ID, URL slug, hidden button or client-side role check as proof of authorization.

## Extension rules

- Add shared contracts here only when multiple Business Suite modules need them.
- Keep module-specific services, forms, types and components inside that module's own `workspace/<module>/` folder.
- Do not duplicate the Supabase client; import the existing client from `src/lib/supabase`.
- Keep regional currency, locale and time-zone settings configurable rather than assuming every tenant uses the same values.
- Do not add unrelated CRM, School Management, Money Lending or Hospital Management code here.

## Current migration dependency

The membership lookup service expects `business_suite_members` and its relationship to `grobaltech_tenants`, as defined in the Business Suite POS foundation migration. The migration is a repository artifact and must be reviewed and applied through the normal database change process before staff membership access is enabled.
