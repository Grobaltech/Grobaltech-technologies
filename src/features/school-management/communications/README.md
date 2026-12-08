# School Communications

School communications provides a tenant-scoped noticeboard for official school announcements and targeted notices.

## Module structure

- `SchoolCommunications.tsx`: noticeboard, composer, filters and read tracking
- `services/communications.service.ts`: Supabase data access and announcement operations
- `index.ts`: public module exports

## Current capabilities

- Compose and save announcements as drafts.
- Publish and archive school notices.
- Target the entire school community, staff, parents/guardians or a selected class and its linked guardians.
- Set low, normal, high or urgent priority.
- Optionally set an expiry date.
- Track each staff member's read status.
- Filter published notices by audience and review drafts.

## Permissions

School Director, Headteacher and the school secretariat can create, publish and archive notices. Active school members can read school notices. Linked guardians can read notices addressed to the entire community, guardians or their learner's active class when using an authenticated guardian account.

## Data and security

- Uses the central Supabase project and existing `school_members`, `guardians`, `student_guardians`, `school_student_enrolments` and `classes` relationships.
- Announcement and read-receipt records are scoped by `school_id`.
- Row Level Security controls school membership, guardian targeting and authoring permissions.
- No separate guardian register, database, Worker or provider credential store is introduced.

## Messaging provider integration

This module currently implements in-app announcements and read tracking. SMS and email delivery are intentionally not sent directly from the browser. The planned integration point is Grobaltech's shared messaging service, which will own provider credentials, sender configuration, routing, delivery callbacks, balance controls and delivery logs. School communications will submit authorized delivery requests through that central service once its contract is available.

## Planned extensions

Guardian portal inbox and receipts, staff direct messages, scheduled campaigns, SMS/email templates, delivery reports, consent/preferences and class-specific communication history.
