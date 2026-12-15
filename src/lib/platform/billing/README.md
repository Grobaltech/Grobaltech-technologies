# Grobaltech Platform Billing

This is the central subscription and commercial-billing service for all Grobaltech platform features. It is deliberately outside individual feature workspaces and Business Suite.

## Coverage

- School Management
- Hospital Management
- Money Lending
- Social Publisher
- Business Suite
- Any future feature registered through `grobaltech_applications` and `grobaltech_tenants`

## Source conversion

| Smart ERP source | Grobaltech destination | Adaptation |
|---|---|---|
| `activate-company.ts` | `activate-company.ts` | Activates a subscription for an existing approved/provisioned Grobaltech tenant through a privileged atomic RPC. It does not create another tenant or account. |
| `delete-tenant.ts` | `delete-tenant.ts` | Safe tenant closure. No cross-feature cascade deletion from browser code. |
| `pricing.ts` | `pricing.ts` | Locked prices and grandfathering, with feature-aware plan eligibility. |
| `proration.ts` | `proration.ts` | Proration for monthly, quarterly, annual and one-time plans. |
| `settings.ts` | `settings.ts` | Reads central platform settings and the Grobaltech organisation profile. |
| `volume-discount.ts` | `volume-discount.ts` | Multi-tenant discounts using configurable platform tiers. |

## Data and security

The service uses the central Supabase client and shared platform tables. Billing rows link to `grobaltech_tenants.id` and carry `feature_key`; legacy `school_id` references remain for backward compatibility with existing school billing screens.

Activation, rejection and closure require the database RPCs in migration `20261215150000_platform_billing_all_features.sql`. Those functions enforce active platform-administrator access and perform related changes transactionally. Never replace these RPCs with direct browser-side status updates.

Tenant closure is intentionally non-destructive. Feature data is retained; physical erasure must be a separately authorised, feature-aware retention workflow. This avoids deleting records from an unrelated feature or bypassing legal/audit retention.

The migration has been added to the repository but has not been applied to Supabase. Do not consider the RPC-backed operations live until it is applied.
