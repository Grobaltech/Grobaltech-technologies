# School operational settings

The School Dashboard settings workspace loads and saves the active school's row in `public.school_operational_settings` using the authenticated Supabase client.

## User experience

- Everyday settings use labelled forms for school profile, locale, curriculum, finance, attendance, timetable, boarding, transport and staffing.
- Repeated values such as class levels, streams, academic years, terms, subjects and staff positions are entered one per line.
- Complex structures such as fee schedules, timetable periods, grading rules and appointment policies accept validated JSON in clearly labelled fields.
- Less frequently used areas (modules, AI assistants, notes, website and integrations) retain the advanced JSON editor.
- The editor is an extensible configuration workspace; it does not imply that every existing school module already consumes every setting. Module-by-module integration remains a separate implementation step.

## Design rules

- Settings are scoped by the active `school_id`; never infer a school from a global default.
- Schools can define different classes, curriculum, terms, fee structures, timetable, boarding, transport and staffing. No universal school policy is imposed.
- Uganda locale defaults (`UG`, `UGX`, `Africa/Kampala`) are editable starting values.
- The director/headteacher/owner/admin leadership roles and Grobaltech platform administrators can manage configuration, subject to database RLS.
- AI settings store assistant enablement and school-specific instructions/references only. AI source documents remain in the dedicated tenant-scoped knowledge system.
- Notes settings store categories, templates, permissions and retention rules, not private notes themselves.
- Domain details are read from `school_domains`. Custom-domain onboarding and DNS/TLS activation remain a controlled hosting operation.

Supabase is the live source of truth. The corresponding `school-sites/<slug>/` folder is a version-controlled, non-secret operational export.

## Connected operational settings

The shared loader at `operationalSettings.service.ts` reads only the current tenant's `school_operational_settings` row. Current module integrations:

- Finance: the school's configured locale currency preselects fee and expense forms. Existing fee items and payments retain their own saved currency.
- Attendance: configured attendance sessions determine the available register sessions; disabling boarding removes boarder-only sessions. The configured minimum attendance target is displayed with the register.
- Timetable: school start time, period length and configured breaks are used when creating lessons and validating timetable entries.
- AI hub: assistant enablement preferences hide assistants disabled by the school, while the existing role permissions remain authoritative.
- Dashboard: explicitly disabled modules are removed from navigation; boarding and transport navigation follows their school-level enablement switches. The settings area itself remains available to school leadership so a module can be re-enabled.

These are live reads from Supabase. The GitHub operational folder remains an export/snapshot and is not read by the running modules.
