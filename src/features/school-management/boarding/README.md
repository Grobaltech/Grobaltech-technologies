# Boarding & Accommodation

The Boarding module manages residential learners, accommodation capacity, bed assignments, leave permissions and boarding roll calls. It uses the central Grobaltech Supabase project and is integrated into the existing School Dashboard.

## Dedicated roles

- **Boarding Master** (`boarding_master`): leads boarding operations, manages houses, rooms, beds and learner allocations, approves leave, records returns and oversees roll calls.
- **Assistant Boarding Master** (`assistant_boarding_master`): supports daily boarding supervision and roll-call duties. Database policies allow read access to accommodation and allocation records, creating leave requests and recording roll calls. Structural accommodation changes and leave decisions remain with the Boarding Master and school leadership.

The School Director, Headteacher and Grobaltech platform administrators retain oversight. These roles do not grant unrelated academic, finance or general staff administration permissions.

## Implemented files

- `SchoolBoarding.tsx`: overview, houses and beds, allocations, leave register and boarding roll call screens.
- `services/boarding.service.ts`: tenant-scoped data access and operations.
- `index.ts`: public module exports.

## Database model

- `school_boarding_houses`: boarding houses and house masters.
- `school_boarding_rooms`: rooms and accommodation capacity.
- `school_boarding_beds`: individually tracked beds.
- `school_boarding_allocations`: learner-to-bed assignments with active allocation uniqueness.
- `school_boarding_leave_requests`: permission, approval, destination, expected and actual return records.
- `school_boarding_roll_calls` and `school_boarding_roll_call_entries`: morning, evening, night and special house registers.

Every table has RLS enabled, school-scoped foreign keys and explicit authenticated grants. Active bed and active learner allocation uniqueness is enforced by database indexes. Boarding learners are selected from the existing `students.boarding` flag; the module does not create a parallel learner registry.

## Scope boundaries

The existing school attendance module continues to own ordinary school-day, winter and prep attendance. Boarding roll calls record residential presence independently. Automated guardian SMS, visitor management, meal plans, incident case management and boarding fee assessment can be added in later increments without replacing the current model.
