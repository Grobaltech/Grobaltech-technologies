# Grobaltech School AI Improvement and Training

## Do not train a foundation model from scratch

The initial product uses an OpenAI model with retrieval-augmented generation (RAG). Verified knowledge is retrieved at request time. This keeps curriculum updates manageable and lets schools maintain their own policies without training a new model for every change.

## Improvement pipeline

1. Collect optional answer ratings and correction suggestions.
2. Keep feedback separate from learner records and avoid storing full conversations by default.
3. Review feedback by authorised Grobaltech reviewers or school administrators.
4. Convert only verified, rights-cleared and de-identified examples into curated examples.
5. Keep national examples separate from school-specific examples.
6. Evaluate candidate prompts/models against a fixed test set before release.
7. Consider fine-tuning only after enough high-quality, consistent examples exist and an evaluation demonstrates a measurable benefit.

## Data boundaries

- School-specific feedback and examples remain in that school's scope.
- A school's material is never promoted into the national corpus without explicit approval and a rights/privacy review.
- Identifiable learner information is not used for shared-model training.
- Fine-tuning exports contain only approved examples and no secrets, identifiers or private school records.
- Human approval remains required for grading policy, safeguarding, discipline and high-impact learner decisions.

## Initial evaluation set

Build tests for:
- Uganda curriculum accuracy and source citation.
- O-Level selection rules: eight school-selected compulsory subjects and two learner electives.
- A-Level combinations: only combinations configured by the school.
- Age-appropriate explanations and academic integrity.
- Public website assistant refusing to invent unpublished information.
- Role permissions and school tenant isolation.
- Safe handling of sensitive learner information.
