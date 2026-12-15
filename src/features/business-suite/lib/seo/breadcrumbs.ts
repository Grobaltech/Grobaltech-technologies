export interface BreadcrumbItem {
  name: string;
  url?: string;
}

/**
 * Build Schema.org BreadcrumbList structured data for the current Business Suite
 * host. Relative breadcrumb paths are resolved against baseUrl; absolute URLs
 * are retained unchanged.
 */
export function generateBreadcrumbJsonLd(
  items: BreadcrumbItem[],
  baseUrl?: string,
) {
  const origin = (baseUrl ?? (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => {
      const url = item.url
        ? (/^https?:\/\//i.test(item.url)
            ? item.url
            : origin
              ? new URL(item.url, origin).toString()
              : undefined)
        : undefined;

      return {
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        ...(url ? { item: url } : {}),
      };
    }),
  };
}
