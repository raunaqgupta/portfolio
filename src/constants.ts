// Constants used across the site

export const SITE_URL = "https://www.raunaqgupta.com";
export const SITE_NAME = "Raunaq Gupta";
export const DEFAULT_DESCRIPTION = "Personal website of Raunaq Gupta";
export const DEFAULT_AUTHOR = "Raunaq Gupta";
export const IMAGE_BUCKET_URL = "https://r2-image.raunaqgupta.workers.dev";

export const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
};

export const ROUTES = {
  HOME: "/",
  PORTFOLIO: "/portfolio",
  BLOG: "/blog",
  INTERNAL: "/internal",
  AUDIO: "/audio",
} as const;

export const CATEGORIES = {
  RECIPE: "recipe",
  POEM: "poem",
  POST: "post",
  MICRO: "micro",
  AUDIO: "audio",
  PORTFOLIO: "portfolio",
  COLLECTION: "collection",
} as const;

// Project pages under /portfolio/ sit behind Cloudflare Access (see #322).
// Images on those pages are served from the www origin under this path, so
// Access covers them too; a Pages Function proxies them to the image Worker
// (functions/portfolio/img/[[path]].js).
export const GATED_IMAGE_PATH = "/portfolio/img";
