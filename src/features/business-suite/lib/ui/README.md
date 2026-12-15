# Business Suite UI tokens

Port of the original Smart ERP `src/lib/ui/tokens.ts` into the Vite/React
Business Suite feature.

The token module exports the original color scales, status class mappings,
spacing, typography, radii, shadows, z-index layers, transition timings,
component size variants, breakpoints and modal widths.

Tailwind utility class values are retained for compatibility with the
application's Tailwind styling. These tokens are design metadata; they do not
render components or change the platform-wide Grobaltech theme by themselves.
Unknown status values safely fall back to the draft style.

Import through `index.ts`. No additional package is required.
