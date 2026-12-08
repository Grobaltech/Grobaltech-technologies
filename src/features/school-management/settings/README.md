# School operational settings

The settings workspace is rendered inside the shared School Dashboard at **School settings**. It loads and saves the active school's row in `public.school_operational_settings` using the authenticated Supabase client.

## Design rules

- Settings are scoped by the active `school_id`; never infer a school from a global default.
- The configuration is deliberately extensible JSON so schools can model different Ugandan and international school structures without forcing a common class, curriculum, term, fee, timetable or staffing template.
- Uganda locale defaults (`UG`, `UGX`, `Africa/Kampala`) are starting values, not imposed school policies.
- The director/headteacher/owner/admin leadership roles and Grobaltech platform administrators can manage the configuration, subject to database RLS.
- AI settings store assistant enablement and school-specific instructions/references only. AI source documents remain in the dedicated tenant-scoped knowledge system.
- Notes settings store categories, templates, permissions and retention rules, not the private notes themselves.
- Domain details are read from `school_domains`. Actual custom-domain onboarding and DNS/TLS activation remain a controlled hosting operation; a domain must resolve to the existing tenant.

The database is the live source of truth. The corresponding `school-sites/<slug>/` folder is a version-controlled, non-secret operational export.
