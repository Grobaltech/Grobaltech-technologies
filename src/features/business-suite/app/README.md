# App route structure

This folder mirrors the route groups and page/API domains recorded from the original Retail Smart ERP source inventory.

- Route groups such as `(auth)`, `(dashboard)`, and `(landing)` are source-organization labels, not literal URL segments.
- Page folders are placeholders for React route/page adaptations.
- `api/` folders document original API domains only. Next.js route handlers must be reviewed and adapted to Grobaltech's existing backend architecture; they are not copied or executed here.
- `account/`, `c/`, `sys-control/`, and `uploads/` remain separate source areas for later review.

The current files are structural markers only. They do not claim functional parity. Existing React routes and workspace modules remain in place.
