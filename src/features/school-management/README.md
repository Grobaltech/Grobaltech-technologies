# School Management Feature

The School Management application is a feature within the existing Grobaltech Technologies React/Vite application. It uses the existing central Supabase project, authentication and tenant-scoped Row Level Security. It does not have a separate repository, Worker or database.

## Module ownership

- `overview/`: public feature landing and entry point
- `workspace/`: authenticated school workspace composition
- `dashboard/`: role-aware dashboard presentation
- `administration/`: Grobaltech-side school administration and oversight
- `admissions/`: school applications, onboarding and application status
- `authentication/`: school login experience
- `portal/`: learner/guardian-facing portal
- `academic/`: levels, grading, subject policy, academic workflows and report verification
- `students/`: student and school registers
- `operations/`: day-to-day school operations
- `staff/`: staff compensation and payroll-related screens
- `website/`: public school website renderer
- `shared/`: reserved for genuinely cross-module components, hooks, services, types and utilities as they are extracted; do not add empty or duplicate abstractions

## Compatibility

Existing route imports under `src/pages`, school component imports under `src/components/schools`, and legacy helper imports under `src/features/schools` remain thin compatibility facades. New feature code should import from this feature folder directly.

## Per-school website data

Root `school-sites/<school-slug>/` folders contain each school's website configuration, pages, branding, media and publishing metadata. They are deliberately separate from shared application source. Live tenant and operational data remain in central Supabase.

## Tenant boundaries

Resolve school context from authenticated membership and rely on database RLS. Never hardcode one school as the shared tenant. Do not add demo schools or learner records as part of structural refactoring.
