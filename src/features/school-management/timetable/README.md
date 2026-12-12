# Timetable & Teaching

This module owns school timetable lesson scheduling. The combined academic workflow remains the existing UI entry point, while timetable writes are handled here.

## Current implementation

- `services/timetable.service.ts`: tenant-scoped, stream-specific timetable lesson creation and input validation.
- `index.ts`: public timetable service exports.
- `academic/services/academic-workflow.service.ts`: staged timetable reads. Opening the screen loads only the academic-year index and class metadata; selecting a year loads that year's terms, streams and teacher allocations; selecting a term loads only that term's timetable entries.
- The timetable screen requires academic year, term, class and stream selections before displaying an individual weekly timetable.

## Existing data model

Uses the existing `school_timetable_entries` table and its school-scoped foreign keys to classes, academic years and terms. No parallel timetable table is introduced.

## Validation and security

- Every insert includes the selected `school_id`, `academic_year_id`, `term_id`, `class_id` and `stream_id`.
- The timetable display and scheduler use the school's Monday–Friday teaching week.
- Lesson end time must be later than start time.
- Supabase RLS and existing foreign-key/check constraints remain authoritative for membership and data integrity.
- Existing 40-minute lesson and school-day presentation defaults remain in the shared workflow.

## Compatibility

The academic mutations service re-exports the timetable insert function for legacy imports.
