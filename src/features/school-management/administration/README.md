# Administration

Owns the Grobaltech-side school administration screens, school oversight and administrative controls.

Keep school approval and tenant lifecycle actions here when they are implemented as administration UI. Reusable tenant provisioning workflows should be extracted to a dedicated service rather than duplicated in screens.

Use the shared Supabase client and existing authorization/RLS policies. Do not bypass tenant membership checks or create a second database.
