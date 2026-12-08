# Public Website Assistant

A visitor-facing AI assistant embedded in each school's public website. It answers questions about that specific school using approved, school-published information.

## Intended capabilities

- Answer questions about the school's identity, history, values, mission, vision and leadership.
- Explain admissions, entry requirements, application steps, fees information approved for public display, term dates and school calendar.
- Provide information about classes, curriculum, subjects, co-curricular activities, boarding, transport, meals, facilities and available services.
- Explain how parents can contact the school, visit, apply or reach the appropriate office.
- Guide visitors to relevant pages, forms, notices and contact channels on the school's website.
- Support natural-language questions and follow-up questions, including common local phrasing.

## Knowledge sources and publishing controls

- Use only information explicitly approved for public disclosure by the school.
- Prefer the school's published website pages, approved FAQs, public notices, prospectus and public-facing policy summaries.
- Keep a school-specific knowledge boundary; never retrieve another school's content.
- Provide links or identify the relevant website page when possible.
- If information is missing, outdated, ambiguous or not approved for publication, say so and direct the visitor to the school's official contact channel. Do not guess.
- Give school administrators a review/publish workflow for FAQs and curated answers before they become assistant knowledge.
- Keep public visitor conversations separate from authenticated learner, guardian and staff records.

## Privacy and safety

- The assistant is public-facing and must not disclose learner records, staff private details, guardian contacts, internal reports, financial ledgers or confidential school operations.
- Do not reveal unpublished admissions decisions, individual learner performance, attendance or disciplinary information.
- Do not collect sensitive personal information in chat. Direct applications to the school's official secure forms.
- Clearly identify itself as an automated assistant and offer a human contact route.
- Log only the minimum operational data needed, with a school-configurable retention policy.

## Implementation boundaries

- This is a sub-capability of School AI, not a separate application, Worker or database.
- Resolve the school from the public website's verified school slug/domain mapping, not from visitor-supplied identifiers.
- Enforce strict school scoping in every knowledge lookup.
- Use approved public content and a server-side AI provider adapter; never expose provider credentials in browser code.
- Keep the provider replaceable and apply rate limits, abuse protection and safe fallback responses.
- Do not connect this public assistant directly to private operational tables. Build a curated public knowledge layer from approved content.
- The assistant should answer questions and guide visitors; it must not make admissions, fee waiver, employment or other binding decisions.
