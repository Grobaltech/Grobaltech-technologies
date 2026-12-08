# Examinations & Results

This module owns assessment setup, marks entry, assessment publication and term-report persistence. The existing academic workflow screen remains the shared user interface for examinations and timetable operations; it imports examination mutations from this module.

## Current implementation

- `services/examinations.service.ts`: tenant-scoped assessment creation, mark entry, result publication and term-report persistence.
- `index.ts`: public service exports.
- Shared grading profiles remain in `../academic/grading.ts`; the module does not maintain a duplicate grading scale.
- The shared academic workflow continues to own the combined screen until its timetable and examination interfaces can be separated without breaking existing routes.

## Existing data model

Uses the established central Supabase tables:
- `school_assessments`
- `school_assessment_marks`
- `school_term_reports`
- Existing enrolments, classes, terms, subjects, attendance and competency observations for reports.

No parallel assessment, mark, or report tables are introduced.

## Security and workflow

- Every mutation carries the selected `school_id`; queries also filter by it.
- Supabase RLS remains the authority for school membership, leadership permissions and teacher subject assignments.
- Assessment marks are checked against the persisted assessment maximum and cannot be changed through this service after publication.
- Official report creation/publication remains restricted by the existing database policies.
- Assessment and report publication uses the existing status and QR-verification workflow.

## Compatibility

Legacy academic service exports re-export the examination operations from this module so existing imports remain valid during the folder-by-folder reorganisation.
