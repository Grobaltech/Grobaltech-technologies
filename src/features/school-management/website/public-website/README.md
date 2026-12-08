# Public school website

Renders each school's published website for visitors using published pages, approved branding and website settings from the central Supabase tenant. It embeds the school-scoped Public Website Assistant. Website editing and publishing are handled by the sibling `../website-studio/` CRM module.

## Extracted modules

- `site-shell/SchoolWebsiteShell.tsx` — theme-aware page shell.
- `header-navigation/HeaderNavigation.tsx` — responsive navigation, portal access and breadcrumbs.
- `hero/Hero.tsx` — Swiper hero slides and page-title fallbacks.
- `page-sections/SectionContent.tsx` — renderer for published section types.
- `gallery/FooterGallery.tsx` — footer image gallery.
- `admissions-contact/SchoolQuickActions.tsx` — admissions, programmes and contact shortcuts.
- `footer/Footer.tsx` — school information, contacts, useful links and social links.
- `routing-data/websiteRouting.ts` — route and page URL resolution.

`SchoolWebsite.tsx` remains the data-loading and page orchestration layer. Supabase reads continue to use the shared tenant-scoped school records; this extraction does not create per-school copies of the application.