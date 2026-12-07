# Grobaltech Business Suite

Grobaltech Business Suite is being recreated natively inside the existing Grobaltech Technologies React application.

## Integration rules

- This feature lives at `src/features/business-suite/`, alongside the existing feature folders.
- Recreate and adapt the reference ERP functionality progressively, folder by folder and file by file. Do not copy the Next.js application wholesale.
- Use the existing Grobaltech Supabase project, database, Auth configuration, shared client, and established data-access patterns.
- Do not create a separate database, Supabase project, D1 database, standalone Worker, or independent authentication system.
- Keep the feature isolated from other Grobaltech features and preserve the existing public website shell, routing, and deployment.
- All company-owned records must be designed for tenant isolation and enforced by database policies, not only by frontend filters.

## Business categories

1. Retail
2. Supermarket
3. Restaurant
4. Auto Service
5. Vehicle Dealership

## Progressive implementation

The first phase establishes the React feature boundary and integration conventions. Subsequent phases will recreate shared business foundations, then category-specific workflows, while reviewing the reference repository one folder at a time.

No production schema changes should be made until the existing Supabase schema, naming conventions, and tenant model have been reviewed and the required migration has been prepared.
