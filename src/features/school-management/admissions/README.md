# Admissions

This feature area contains two distinct admission processes. Keep them separate:

## Grobaltech school onboarding

- `SchoolRegister.tsx` and the existing school application/status services and routes manage an institution applying to join Grobaltech.
- This is the school-tenant onboarding process. It is not a learner application.

## Learner admissions

- `LearnerAdmissions.tsx` manages learner applications to an already active school.
- Online applications are submitted by a signed-in parent, guardian or student at `/schools/:slug/admissions`.
- School-based applications are captured by authorised school staff from the school dashboard's **Learner admissions** section.
- Both channels create a record in `school_admission_applications` and appear in one tenant-scoped admission register.
- Parent, guardian and student portals show the applicant's own admission applications and allow the applicant to accept an offer.
- Staff capture and review are separate from enrolment confirmation. Only an active Headteacher or Director of Studies can confirm enrolment.
- Confirmation is transactional: it creates or reuses the learner/person/guardian records, links the guardian account where the verified email matches, creates the academic enrolment, updates the learner status, and records the approver and timestamp.
- Status history is retained in `school_admission_status_history`; confirmation evidence is retained in `school_admission_enrolment_confirmations`.

The learner admissions schema and permission checks are defined in `supabase/migrations/20261211010000_school_learner_admissions.sql`. All learner admission data remains in the central Supabase database with school-level tenant isolation. Do not introduce a separate database or Worker for this module.

## Uganda location data attribution

The shared learner-admission location picker uses `src/data/uganda-administrative-units.json`, sourced from `kakandemanwell/uganda`. The data is provided under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence. Its village-level administrative records are based on the Uganda Electoral Commission July 2022 gazetteer; district and city updates in the source include 2026 updates. Attribution is retained here and in the source JSON metadata, not displayed as applicant-facing form text.

Public admissions pages on school domains must render through `SchoolWebsite` so the admissions form remains inside the school's published website shell, including its navigation and footer.
