# School Management Feature

Shared multi-tenant School Management application inside Grobaltech Technologies. It uses the existing central Supabase project, central authentication and tenant-scoped Row Level Security. It is not a separate Worker or repository.

## Module ownership

- `overview/`: feature overview and entry point
- `workspace/`: authenticated school workspace composition
- `dashboard/`: role-aware dashboard views
- `administration/`: Grobaltech school administration and oversight
- `admissions/`: school applications, onboarding and application status
- `portal/`: learner/guardian-facing portal
- `academic/`: levels, grading, subject policy and academic workflows
- `students/`: student and school registers
- `operations/`: day-to-day school operations
- `staff/`: staff compensation and payroll-related screens
- `website/`: public school website renderer
- `shared/`: reusable components, hooks, services, types and utilities

## Compatibility

Existing route imports under `src/pages`, school component imports under `src/components/schools`, and helper imports under `src/features/schools` remain thin compatibility facades. New development should import from this feature folder directly.

## Per-school website data

Root `school-sites/<school-slug>/` folders contain each school's website configuration, pages, branding, media and publishing metadata. They are separate from shared application source. Live tenant and operational data remain in central Supabase.

## Tenant boundaries

Resolve school context from authenticated membership and rely on database RLS. Never hardcode one school as the shared tenant. Do not add demo schools or learner records as part of structural refactoring.
