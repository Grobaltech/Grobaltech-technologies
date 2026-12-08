# School portals

This folder contains five separate, authenticated school portal entry points:

- **School administrators** — director, headteacher, deputies and academic leadership.
- **Teachers** — class teachers, subject teachers and general/assistant teachers.
- **Non-teaching staff** — bursary, secretarial, library, boarding, transport, stores, procurement, catering, sports and other support appointments.
- **Students** — each learner sees only their own linked learner record and academic information.
- **Parents** — guardians see only learners linked through the school's guardian relationship records.

The administrator, teacher and non-teaching workspaces reuse the shared school dashboard shell but filter active school memberships to the portal's role group. The student and parent portals share presentation and data-loading code while enforcing distinct account audiences. All records remain in the central Supabase project and rely on existing tenant-aware RLS policies. Do not duplicate databases, create a D1 database, or weaken membership/guardian checks when extending these portals.

Routes: `/schools/administrators`, `/schools/teachers`, `/schools/non-teaching`, `/schools/students`, and `/schools/parents`.
