# Dealership default data

Converted from the original Smart ERP `src/lib/data/` folder.

- `default-checklists.ts` preserves the full vehicle inspection checklist templates and body-type resolver.
- `default-vehicle-types.ts` preserves the default vehicle catalogue and body-type display names.

Both files are placed with the Business Suite dealership domain because the data is specifically for vehicle inspections and dealership workflows, not shared platform data. The source is framework-independent TypeScript and required no Next.js-to-React runtime rewrite.
