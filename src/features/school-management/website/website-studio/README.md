# Website Studio CRM

Private school website management interface for authorised staff. Owns page editing, section composition, theme identity helpers, media management, drafts, preview and publishing. All records and storage paths remain scoped to the active school tenant in the central Supabase project.

## Extracted modules

- `page-management/PageManagementPanel.tsx` — create, select and list school pages.
- `section-builder/sectionModel.ts` — shared section/page types, presets and factories.
- `content-editor/SectionEditorWorkspace.tsx` — section ordering, visibility, hero settings and content-item editing.
- `media-library/SchoolMediaLibrary.tsx` — school-scoped media browsing and uploads.
- `theme-branding/themeBranding.ts` — public theme CSS variables and header identity resolution.
- `preview-publishing/PreviewPublishingPanel.tsx` — preview/public links and draft/publish actions.

`WebsiteStudio.tsx` remains the orchestration layer for state and Supabase persistence. The public-facing output is rendered by the sibling `../public-website/` module.