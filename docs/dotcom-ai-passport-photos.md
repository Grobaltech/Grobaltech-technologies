# Dotcom AI Passport Portrait Assignment

## Scope (fixed allowlist)

Only these school tenants are in scope:

| School | school_id | Unique student records |
|---|---|---:|
| Dotcom Nursery and Primary School | 241df673-7926-4229-863b-a2b0d7171860 | 2,550 |
| Dotcom Secondary School | 2fdbda5b-eee3-49d7-b6f3-9cad35979711 | 1,064 |
| **Total** | | **3,614** |

Explicitly excluded: Grobaltech Nursery and Primary School and St. Gonzaga School High-school Bushenyi. The job must fail closed if any student belongs to a school outside the allowlist.

## Identity and history rules

- Generate/assign one portrait per distinct `students.id`, never per enrolment row.
- Enrolment and promotion history is not modified.
- Repeated learners retain the same portrait across years, terms, classes and streams because the portrait path is keyed by the stable student UUID.
- Do not infer that a learner is a new admission solely because they occur in one academic year.
- Do not use names, admission numbers, DOBs or other learner PII in object keys, filenames, prompts, logs or external image-generation requests.

## Portrait specification

Generate individual synthetic, non-identifying, age-appropriate school portrait illustrations. They should be front-facing, shoulders-up, neutral expression, plain light background, school-appropriate clothing, varied Ugandan appearances, and consistent passport-photo framing. These are placeholders, not depictions of the actual learner. Never use a real learner's name or personal details to generate a face. The UI must label them “AI-generated placeholder — replace with actual photograph”.

Do not create one large contact sheet and treat it as 3,614 portraits. Every student must receive an independently generated image file. Validate dimensions, format, file readability and non-empty content before upload.

## Storage and assignment design

- Use the existing Grobaltech original Supabase project only.
- Use a dedicated private Storage bucket, e.g. `student-passport-photos`, with tenant-scoped object paths:
  `<school_id>/<student_id>.webp`.
- Keep object names free of learner PII.
- Upload through an authenticated, admin-authorized application workflow. Never expose a service-role key in Vite/browser code.
- Enforce school tenant isolation in Storage policies and in the assignment endpoint.
- Use an Edge Function or trusted server-side operation to validate the caller's platform/school permissions and the two-school allowlist. The browser may upload files using a short-lived signed upload URL only after authorization.
- Prefer private objects and short-lived signed read URLs. If a public school page needs a portrait, use a narrowly scoped server-side image URL resolver; do not make the whole bucket public.
- Add a source marker to `students` (for example `passport_photo_source` with allowed values `genuine` and `ai_placeholder`). Existing rows with no path remain unassigned. Do not relabel any existing genuine photo.
- Assignment must update only the matching student row where `school_id` is in the fixed allowlist and `passport_photo_path` is null/blank. Never replace a non-empty path.
- Store the stable object path, not an expiring signed URL, in `passport_photo_path`.

## Batch job protocol

1. Preview: select only the two allowlisted schools; return counts by school and count rows with existing photos. No writes.
2. Generate: create one independent image per eligible student UUID. Do not send learner PII to the image generator.
3. Validate: verify every generated file; reject corrupt, duplicate-byte, or incorrectly sized assets.
4. Upload: use resumable batches (suggested 25–50 files) and deterministic object paths. Re-running the batch must safely skip an existing valid object.
5. Assign: update only rows still missing a photo; set `passport_photo_source='ai_placeholder'` in the same database transaction as the path update.
6. Verify: compare eligible student count, uploaded object count, assigned count, missing count, and per-school totals. Verify no excluded school changed and no previously populated photo path was modified.
7. Report: publish counts only, never learner names, admission numbers or student-level lists.

## Idempotency and recovery

- The key is `school_id/student_id`; never use academic year, term, class or stream.
- Upload and assignment are separate resumable phases. A retry must not create duplicate objects or overwrite genuine photos.
- If an upload succeeds but assignment fails, retry assignment for that same object.
- If assignment succeeds but a later verification fails, do not delete or replace photos automatically; produce a reconciliation report.
- Keep a batch manifest containing only student UUID, school UUID, object path, checksum and processing status. Restrict access to authorized administrators and delete the manifest when operationally no longer needed.

## UI integration

- Display the same portrait for a student wherever their stable student record is shown.
- Clearly distinguish AI placeholders from genuine photographs.
- Provide an authorized replacement-photo action; on genuine replacement, update the source marker to `genuine` and retain the existing object only according to the platform's retention policy.
- Support local Supabase Storage paths as well as signed read URLs. Do not assume every `passport_photo_path` is already an HTTPS URL.
- Do not expose private registers or student personal information on public class pages.

## Acceptance checks

- Exactly 3,614 target student records are accounted for, subject to a fresh preflight count.
- All target records with no existing photo receive one unique student-keyed placeholder.
- Repeat enrolments resolve to the same student portrait.
- No record in any excluded school is changed.
- No non-empty existing photo path is overwritten.
- Every assigned path resolves to a valid Storage object.
- UI labels placeholders clearly and can render private Storage paths safely.
- No learner PII is sent to the image generator or written to logs.

## Current execution status

This branch contains the preparation specification only. No portraits have been generated or uploaded, no Storage bucket or policies have been created, no schema migration has been applied, and no student records have been updated. Those steps require the actual per-student image files and a working authenticated Storage upload path.
