# School website feature

The website feature is split into two dedicated modules:

- `website-studio/` — private Website Studio CRM for authorised school staff. It manages the school's website pages, sections, navigation, branding, media, drafts, previews, publishing and SEO. Its application and media library live here.
- `public-website/` — public website renderer. It loads the school's published pages and approved public content for visitors, and embeds the Public Website Assistant.

Both modules use the same central Supabase project and school tenant ID. The Website Studio is the management interface; the public website is its published output. They are not separate school deployments or databases.

Shared presentation effects remain in `src/components/website/WebsiteEffects.tsx`. Legacy import shims are retained temporarily for compatibility while callers migrate to these feature-local modules.
