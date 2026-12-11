# School Management Feature

The School Management application is a feature within the existing Grobaltech Technologies React/Vite application. It uses the existing central Supabase project, authentication and tenant-scoped Row Level Security. It does not have a separate repository, Worker or database.

## Module ownership

- `overview/`: public feature landing and entry point
- `workspace/`: authenticated school workspace composition
- `dashboard/`: role-aware dashboard presentation
- `administration/`: Grobaltech-side school administration and oversight
- `admissions/`: separate Grobaltech school-tenant onboarding from school-level learner applications, review, applicant tracking and DOS/Headteacher enrolment confirmation
- `authentication/`: school login experience
- `portal/`: learner/guardian-facing portal
- `academic/`: levels, grading, subject policy, academic workflows and report verification
- `students/`: student and school registers
- `operations/`: day-to-day school operations
- `staff/`: staff compensation and payroll-related screens
- `finance/`: fees, receipts, expenses, budgets and financial controls
- `attendance/`: learner/staff registers, attendance history and summaries
- `examinations/`: exam sessions, marks, moderation, results and promotion workflows
- `timetable/`: calendars, periods, class and teacher schedules
- `library/`: catalogue, circulation and overdue tracking; dedicated Librarian and Assistant Librarian membership roles
- `boarding/`: houses, dormitories, allocation and boarder welfare
- `transport/`: vehicles, routes, learner allocation and trip records
- `inventory/`: stores, procurement, stock and fixed assets
- `communications/`: announcements, SMS/email adapters, templates and delivery logs
- `reports/`: cross-module reporting and analytics
- `ai/`: school-scoped AI capabilities including school analysis, teaching and learning assistance, administration, early warning, O-Level subject advisory and A-Level combination guidance
- `website/`: public school website renderer
- `shared/`: reserved for genuinely cross-module components, hooks, services, types and utilities as they are extracted; do not add empty or duplicate abstractions

Each module owns its own `components/`, `pages/`, `services/`, `hooks/`, `types/` and `utils/` as needed. Add subfolders when real implementation files are introduced; avoid empty placeholder files.

## Compatibility

Existing route imports under `src/pages`, school component imports under `src/components/schools`, and legacy helper imports under `src/features/schools` remain thin compatibility facades. New feature code should import from this feature folder directly.

## Per-school website data

Root `school-sites/<school-slug>/` folders contain each school's website configuration, pages, branding, media and publishing metadata. They are deliberately separate from shared application source. Live tenant and operational data remain in central Supabase.

## Tenant boundaries

Resolve school context from authenticated membership and rely on database RLS. Never hardcode one school as the shared tenant. Do not add demo schools or learner records as part of structural refactoring.
