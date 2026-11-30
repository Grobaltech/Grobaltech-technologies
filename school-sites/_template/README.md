# School website folder template

Provisioned school folders use this layout:

- `school.json` — public school profile and tenant reference
- `branding.json` — colours, typography and identity
- `website-settings.json` — selected website theme and settings
- `navigation.json` — page order and publication status
- `pages/` — editable and published page snapshots
- `media/` — media references and storage guidance
- `backups/` — restore and version-history guidance

The live source of truth remains Supabase. This folder is a version-controlled export for portability, review and domain migration readiness.
