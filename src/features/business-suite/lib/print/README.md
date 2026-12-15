# Business Suite print utilities

Converted all three files from the original Smart ERP `src/lib/print/` folder.

- `types.ts`: document types, paper formats, default settings, margin and copy limits.
- `template-renderer.ts`: letterhead composition and page/template CSS.
- `print-executor.ts`: margin/copy clamping, print stylesheet generation, hidden-iframe printing and popup fallback.

## React/Vite adaptation

The original Next.js client directive was removed. These utilities use browser print APIs only when `executePrint` is called from a browser interaction; types, settings and template helpers remain framework-independent. No Next.js routes or server handlers were introduced.

## Safety note

`renderWithLetterHead` and `executePrint` intentionally accept HTML content, matching the source contract. Only pass trusted/generated document markup and sanitize any user-configurable letterhead HTML and custom CSS before saving or rendering it. Do not treat tenant-supplied HTML as trusted.

Default document settings and paper dimensions are preserved. This folder provides the shared print engine; feature-specific document layouts and UI consumers remain separate.

No tests or build were run.
