# Timetable & Teaching

This module owns school timetable lesson scheduling. The combined academic workflow remains the existing UI entry point, while timetable writes are handled here.

## Current implementation

- `services/timetable.service.ts`: tenant-scoped timetable lesson creation and input validation.
- Opening the academic workflow loads only school setup metadata (classes, streams, years, terms and staff). Learners, subject offerings and teacher assignments are loaded only for the selected academic year.
- The timetable screen requires an academic year first, then a term, then a class. Lesson retrieval is filtered by school, academic year and term; changing the year or term reloads only that timetable period.
- `index.ts`: public timetable service exports.
- Timetable reads and the shared class/teacher/term selectors remain in the academic workflow data loader until the screen is separated without breaking existing routes.

## Existing data model

Uses the existing `school_timetable_entries` table and its school-scoped foreign keys to classes, academic years and terms. No parallel timetable table is introduced.

## Validation and security

- Every insert includes the selected `school_id`.
- Day of week is restricted to Monday–Saturday (1–6).
- Lesson end time must be later than start time.
- Supabase RLS and existing foreign-key/check constraints remain authoritative for membership and data integrity.
- Existing 40-minute lesson and school-day presentation defaults remain in the shared workflow.

## Compatibility

The academic mutations service re-exports the timetable insert function for legacy imports.
