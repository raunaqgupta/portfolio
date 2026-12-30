// Utility functions

import {
  DATE_FORMAT,
  GATED_IMAGE_PATH,
  IMAGE_BUCKET_URL,
  ROUTES,
  SITE_URL,
} from "./constants";

/**
 * Formats a date according to the site's standard format
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", DATE_FORMAT);
}

/**
 * Generates a canonical URL for a page
 */
export function getCanonicalUrl(path: string, siteUrl: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${cleanPath}`;
}

/**
 * Truncates text to a specified length with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}

/**
 * Generates a description from content or uses a fallback
 */
export function getDescription(
  description?: string,
  content?: string,
  fallback: string = "Personal website of Raunaq Gupta"
): string {
  if (description) return description;
  if (content) {
    // Extract first paragraph or truncate content
    const firstParagraph = content.split("\n\n")[0];
    return truncateText(firstParagraph.replace(/[#*`]/g, "").trim(), 160);
  }
  return fallback;
}

/**
 * Whether a link points at a project page behind a password
 * (/portfolio/<slug>). Such links render locked until the visitor has signed
 * in (see src/scripts/portfolioAccess.ts).
 */
export function isGatedHref(href: string | undefined): boolean {
  return isSiteHrefUnder(href, ROUTES.PORTFOLIO);
}

/** Whether a link points at a page on this site under the given route. */
function isSiteHrefUnder(href: string | undefined, route: string): boolean {
  if (!href) return false;
  try {
    const url = new URL(href, SITE_URL);
    return (
      new URL(SITE_URL).hostname.replace(/^www\./, "") ===
        url.hostname.replace(/^www\./, "") &&
      url.pathname.startsWith(`${route}/`)
    );
  } catch {
    return false;
  }
}

/**
 * On a gated project page, an image from the public image Worker is loaded
 * through the www origin instead (GATED_IMAGE_PATH), so the password gate covers it.
 * Other URLs, and images on any other page, are returned unchanged.
 */
export function gatedImageUrl(src: string, pagePath: string): string;
export function gatedImageUrl(
  src: string | undefined,
  pagePath: string,
): string | undefined;
export function gatedImageUrl(src: string | undefined, pagePath: string) {
  if (!src || !pagePath.startsWith(`${ROUTES.PORTFOLIO}/`)) return src;
  if (!src.startsWith(`${IMAGE_BUCKET_URL}/`)) return src;
  return GATED_IMAGE_PATH + src.slice(IMAGE_BUCKET_URL.length);
}

/** A side project's page here (/projects/<slug>), which opens in the home
 *  page's projects section (#341, #407). Public, unlike the gated portfolio pages. */
export function isProjectPageHref(href: string | undefined): boolean {
  return isSiteHrefUnder(href, ROUTES.PROJECTS);
}
