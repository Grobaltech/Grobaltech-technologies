# Business Suite source-aligned folder structure

This structure mirrors the major folders under the original Retail Smart ERP `src/` tree while keeping the existing React implementation intact.

- `app/`: source route groups and page areas. Next.js App Router conventions are reference-only; routes must be adapted to Grobaltech React routing.
- `components/`: source component domains, to be reviewed and recreated as React components.
- `hooks/`: source hooks, to be mapped against existing Grobaltech hooks before porting.
- `lib/`: source domain logic and services, to be adapted to the existing application architecture.
- `public/`, `scripts/`, and `docs/`: relevant feature assets, transition utilities, and documentation.

The existing `overview/`, `shared/`, and `workspace/` implementation is preserved. No files have been moved or overwritten. The placeholders are structural markers only; they do not indicate that the corresponding functionality has been recreated.

Database migrations, Supabase integration, production deployment, and Next.js server/API execution are outside this transition step.
