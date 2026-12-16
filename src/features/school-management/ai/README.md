# School AI Module

Grobaltech School AI is a shared education intelligence layer inside the existing School Management feature. It is not a separate application, Worker or database.

## Eight assistants

- `school-analyst/`: school management intelligence.
- `teaching-assistant/`: teacher planning, resources and assessments.
- `learning-assistant/`: learner explanations, practice and revision.
- `administration-assistant/`: school administration support.
- `early-warning/`: supportive, human-reviewed learner risk indicators.
- `o-level-subject-advisor/`: subject selection after Senior Two, following the school's configured ten-subject programme.
- `a-level-combination-assistant/`: Senior Five combination guidance using the school's configured options.
- `public-website-assistant/`: public visitor support using published school information only.

## Shared national intelligence, private school knowledge

- One national knowledge corpus contains verified Uganda-wide curriculum and education references.
- Every school can maintain a separate private knowledge corpus for its own policies, handbooks, fees, timetable and approved materials.
- Retrieval always includes national material plus only the currently authorised school's material.
- Public website visitors receive only public national material and published public information for the relevant school.
- School records and learner data are never added to the shared national corpus by default.

## Architecture

- Google Gemini is the model provider, called only from Supabase Edge Functions.
- Supabase remains the single central database and storage platform.
- Supabase pgvector stores 1536-dimensional embeddings for Gemini `gemini-embedding-001`.
- `school_ai_knowledge_sources` tracks provenance, scope, audience and publication status.
- `school_ai_knowledge_chunks` stores text chunks and embeddings.
- `school_ai_feedback` collects optional ratings and corrections for review.
- `school_ai_curated_examples` stores only reviewed examples for evaluation and possible future fine-tuning.
- All four tables have RLS enabled and deny direct client access; trusted server-side code uses service-role access.
- `match_school_ai_knowledge` is service-role-only and filters school-scoped knowledge by the authorised school ID.

## Current provider configuration

The School AI assistant and knowledge-base services use the centrally managed Gemini API key:
- `GEMINI_API_KEY` — Supabase Edge Function secret; never expose it in browser code.
- Chat model defaults to `gemini-3.8-flash`, with `gemini-3.5-flash-lite` as fallback. An optional `SCHOOL_AI_GEMINI_MODEL` may override the primary model.
- Knowledge embeddings use `gemini-embedding-001` with 1,536 dimensions to match the existing pgvector schema. Query embeddings use `RETRIEVAL_QUERY`; stored document chunks use `RETRIEVAL_DOCUMENT`.

The School AI services are independent from Business Suite AI entitlements. Keep their role checks, school isolation and knowledge approval workflow intact. Never expose API keys in browser code or repository files.

## Knowledge-base workflow

See `knowledge-base/README.md` for source ingestion, review and retrieval rules.

## Model improvement

See `training/README.md`. Start with retrieval and evaluation, not foundation-model training. Fine-tuning is a later, evidence-led option using approved, rights-cleared and de-identified examples only.

## Security principles

- Preserve existing role checks, active-school membership checks and tenant isolation.
- Never allow a school to retrieve another school's knowledge.
- Never expose private records through the public website assistant.
- Minimise personal data sent to the model.
- Human review is mandatory for high-impact decisions.
