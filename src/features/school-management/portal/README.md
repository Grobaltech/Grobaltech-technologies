# School portals

This folder contains five separate, authenticated school portal entry points:

- **School administrators** — director, headteacher, deputies and academic leadership.
- **Teachers** — class teachers, subject teachers and general/assistant teachers.
- **Non-teaching staff** — bursary, secretarial, library, boarding, transport, stores, procurement, catering, sports and other support appointments.
- **Students** — each learner sees only their own linked learner record and academic information.
- **Parents** — guardians see only learners linked through the school's guardian relationship records.

The administrator, teacher and non-teaching workspaces reuse the shared school dashboard shell but filter active school memberships to the portal's role group. The student and parent portals share presentation and data-loading code while enforcing distinct account audiences. All records remain in the central Supabase project and rely on existing tenant-aware RLS policies. Do not duplicate databases, create a D1 database, or weaken membership/guardian checks when extending these portals.

Canonical school-scoped routes:
- Public school website: `/school/:slug`
- School login: `/school/:slug/login`
- Administrators: `/school/:slug/portal/administrators`
- Teachers: `/school/:slug/portal/teachers`
- Non-teaching staff: `/school/:slug/portal/non-teaching`
- Students: `/school/:slug/portal/students`
- Parents and guardians: `/school/:slug/portal/parents`

Legacy `/schools/...` portal links are retained as redirects to the corresponding school-scoped route. Parent accounts may be linked to more than one school; the parent workspace preserves access to all authorised linked learners while verifying that the parent is linked to the school in the URL.
