# Public website

This is the public-facing website export. The shared Grobaltech website runtime renders published, tenant-scoped content from Supabase. Website Studio manages this content; visitors only see the published public website.

The provisioner writes `school.json`, `branding.json`, `website-settings.json`, `navigation.json` and `pages/` snapshots here. Media binaries remain in tenant-scoped Supabase Storage.
