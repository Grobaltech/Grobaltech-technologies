# Business Suite SEO utilities

## Converted source

- `breadcrumbs.ts` — generates Schema.org `BreadcrumbList` JSON-LD with ordered `ListItem` entries.

Relative breadcrumb paths resolve against the current browser origin, or an explicitly supplied `baseUrl`. Absolute HTTP(S) URLs remain unchanged. This avoids retaining the original RetailSmart production hostname and supports Business Suite tenant/custom domains.

## Usage

```ts
import { generateBreadcrumbJsonLd } from "@/features/business-suite/lib/seo";

const structuredData = generateBreadcrumbJsonLd([
  { name: "Home", url: "/" },
  { name: "Reports", url: "/reports" },
]);
```

The helper returns a plain object. The React page/layout that owns the document head should serialize it into a `script[type="application/ld+json"]` element. This module does not mutate document metadata or assume a particular router/head-management package.

The original `src/lib/seo/` folder contained only `breadcrumbs.ts`; no other source files were omitted. No tests or build were run.
