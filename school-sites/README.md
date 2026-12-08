# School operational folders

Every Grobaltech school receives its own folder at `school-sites/<school-slug>/`.

These folders are tenant-specific operational identity and configuration spaces. They are **not** copies of the shared School Management application.

## Architecture

- Shared application code stays in `src/features/school-management/` and is maintained once by Grobaltech.
- Live settings and operational records remain in the central Supabase database, isolated by `school_id`.
- The school's GitHub folder contains version-controlled, non-secret configuration snapshots and recovery references.
- Each school's settings are independent. A setting, curriculum choice, timetable, fee structure, AI instruction, note template, module preference or website design for one school must never be applied to another school by default.

## Standard folder structure

```text
school-sites/<school-slug>/
  README.md
  school-profile/
    school.json
    branding.json
  settings/
    operational-settings.json
    academic-settings.json
    finance-settings.json
    attendance-settings.json
    timetable-settings.json
    boarding-settings.json
    transport-settings.json
    staff-settings.json
    module-settings.json
  domains/
    domains.json
  website/
    website-settings.json
    navigation.json
    pages/
  ai/
    assistant-settings.json
  notes/
    notes-settings.json
  operations/
    integrations.json
  media/
    README.md
  backups/
    README.md
```

The provisioner also maintains legacy root-level website export files while older consumers are migrated.

## Uganda-aware defaults, not a one-size-fits-all school

New school settings start with Uganda's country code, UGX currency, English language and `Africa/Kampala` timezone. These are locale defaults only. They do not prescribe a school's curriculum, class levels, subjects, academic calendar, terms, assessment rules, fees, boarding arrangements, staffing structure or timetable. Those are configured independently by each school.

## Custom domains and hosting

A school may use its generated Grobaltech address, a school-owned custom domain, or both. The domain record is attached to the existing school tenant; changing a domain must not create a new tenant or move the school's data.

- If the school's DNS zone is managed in Grobaltech's Cloudflare account, the custom hostname can be attached to the shared Worker using Workers Custom Domains.
- If the school keeps DNS with another provider/account, the hosting team must onboard the hostname through Cloudflare for SaaS custom hostnames and complete ownership/DNS and TLS validation.
- Both paths serve the same shared application and school tenant.

## Security and source of truth

Supabase is the live source of truth. GitHub files are export snapshots, not an alternative live database. Never commit passwords, API tokens, domain verification tokens, private learner/staff records, AI knowledge contents or other secrets. AI and notes folders contain school-specific configuration only, not private note contents or AI source documents.
