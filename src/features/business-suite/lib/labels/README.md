# Business Suite labels

Converted all five original Smart ERP files in `src/lib/labels/`.

- `types.ts`: barcode formats, label element/template/item types and physical label sizes.
- `presets.ts`: original retail, restaurant, supermarket, auto-service and dealership presets.
- `barcode-renderer.ts`: SVG-first barcode rendering with canvas fallback and format validation.
- `label-renderer.ts`: dynamic item/company fields, price-code encoding, auto-fit text, images and shapes.
- `label-print.ts`: physical-size print sheets for roll labels, A4 and Letter using the browser print dialog.

Uses browser `bwip-js`; the dependency is declared in the root package. Templates and presets are currently local definitions; persistent tenant-specific template CRUD and printer integrations remain separate work. The browser print dialog is used instead of the original Next.js print executor. No server-only imports or database dependencies are included.
