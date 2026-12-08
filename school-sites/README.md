# School website exports

Each approved school receives a folder here, named with its unique school slug. Every school folder has a dedicated `website/` directory split into two connected parts:

- `website/website-studio/` — the private, school-specific Website Studio CRM workspace. The CRM application itself is shared platform code; school-specific content and permissions remain tenant-scoped in Supabase.
- `website/public-website/` — the public-facing website's version-controlled content and configuration export.

The Website Studio manages the public website. Both parts share the same school identity and tenant-scoped Supabase records. The public website is rendered by the shared Grobaltech runtime; do not create a separate deployment or database per school.

Other school-management modules and tenant configuration remain outside `website/`. Media binaries remain in tenant-scoped Supabase Storage. Git stores configuration/content snapshots for review, portability and version history.
