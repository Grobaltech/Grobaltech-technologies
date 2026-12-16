# Grobaltech School AI Knowledge Base

This layer grounds the eight School AI assistants in verified education material instead of relying on model memory alone.

## Knowledge scopes

- **National**: approved Uganda-wide curriculum and education references. These records have `scope_type = 'national'` and no `school_id`.
- **School**: private school-specific handbooks, approved policies, fee schedules, subject offerings, timetables and notices. Every record has its owning `school_id`.
- National material can be retrieved by every school. School material can only be retrieved for the currently authorised school. The retrieval function enforces this boundary.

## Ingestion lifecycle

1. An authorised school leader enters or pastes an approved text resource in the School AI Knowledge Manager.
2. The ingestion service records its title, scope, audience, source type and content hash, then splits the text into searchable chunks.
3. Gemini embeddings are generated server-side and stored in the Supabase vector column.
4. A reviewer checks the draft source and publishes it through the approval workflow.
5. Only approved/published sources are available to assistants.

The current School AI screen supports text-based ingestion. Direct PDF, DOCX and spreadsheet upload with automatic extraction is not yet implemented; do not present it as an available feature.

Never publish an unverified or copyrighted source merely because it was uploaded. Record source title, issuing organisation, publication date/version and provenance.

## Security

- Knowledge tables have RLS enabled and deny direct `anon` and `authenticated` access.
- Only trusted server-side service-role code can ingest or retrieve chunks.
- Never place a service-role key or Gemini API key in the browser.
- The public website assistant may retrieve only public national knowledge and published public content for the matching school.
- Learner/guardian requests must not retrieve staff-only, leadership-only or school-private content outside their own school.
- Do not index learner names, NINs, guardian contacts, medical details or identifiable academic records as shared national knowledge.

## Embeddings

The vector dimension is 1536, matching the configured Gemini `gemini-embedding-001` output dimensionality. Query embeddings use `RETRIEVAL_QUERY`; stored document chunks use `RETRIEVAL_DOCUMENT`. If the embedding model or dimensions change, migrate the vector column and regenerate all embeddings consistently.
