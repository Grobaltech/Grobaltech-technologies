# School folder template

A provisioned school folder uses this structure:

- `README.md` — school tenant and architecture overview
- `school.json` — school profile and tenant reference
- `website/`
  - `README.md` — relationship between the two website parts
  - `website-studio/README.md` — private Website Studio CRM workspace and shared application-code reference
  - `public-website/` — public website export
    - `school.json` — public school profile and tenant reference
    - `branding.json` — colours, typography and identity
    - `website-settings.json` — selected theme and website settings
    - `navigation.json` — page order and publication status
    - `pages/` — public page snapshots
    - `media/` — media references and storage guidance
    - `backups/` — restore and version-history guidance

The Website Studio is the private CRM used by authorised school staff to manage the public website. The public website is the published output. They share tenant-scoped Supabase data and the shared Grobaltech runtime; they are not separate school deployments or databases.

Other school-management modules and school configuration remain outside `website/`. This folder is a version-controlled export, not the live source of truth. Do not duplicate shared application source code into each school's folder.
