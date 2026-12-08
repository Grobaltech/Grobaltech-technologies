# School AI Module

The School AI module provides five focused AI capabilities over the existing School Management feature. It is a school-scoped feature inside Grobaltech Technologies, not a separate application, Worker or database.

## Capabilities

- `school-analyst/`: management intelligence across enrolment, academics, attendance, finance and operations.
- `teaching-assistant/`: teacher support for lesson plans, schemes of work, assessments and marking guides.
- `learning-assistant/`: learner-facing explanations, practice and revision support.
- `administration-assistant/`: drafting, information retrieval and administrative workflow assistance.
- `early-warning/`: evidence-based indicators for attendance and academic risk, with human review.
- `o-level-subject-advisor/`: supports subject selection after Senior Two, helping learners narrow the broad S1–S2 programme (approximately 10–15 subjects) to the school's configured 10-subject O-Level programme.
- `a-level-combination-assistant/`: helps learners entering Senior Five compare the A-Level combinations actually offered by their school.
- `public-website-assistant/`: answers public visitors' questions about a specific school using only school-approved website content, FAQs and public notices; it never exposes private student or operational records.

## Shared design rules

- Resolve school context from the authenticated user's active school membership; enforce `school_id` boundaries and existing Supabase RLS.
- Respect role permissions and field-level sensitivity. Never expose finance, learner, guardian or staff information to an unauthorized user.
- Keep provider credentials and model calls on trusted server-side infrastructure. Do not put API keys in browser code.
- Keep the model/provider replaceable behind a shared adapter when implementation begins.
- Treat generated content and analysis as assistance, not authoritative school decisions. Require human review for grading, discipline, safeguarding, financial actions and learner interventions.
- Minimize personal data sent to models; avoid sending direct identifiers unless necessary and explicitly permitted.
- Do not create a second school database or duplicate existing records.

Each capability owns its implementation files and may add `components/`, `pages/`, `services/`, `hooks/`, `types/` and `utils/` as needed. Shared AI infrastructure should be introduced only when its actual implementation is designed.
