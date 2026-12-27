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
  // Dates are written as days, which parse to midnight UTC.
  timeZone: "UTC",
};

export const ROUTES = {
  HOME: "/",
  PORTFOLIO: "/portfolio",
  PROJECTS: "/projects",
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
  PROJECT: "project",
} as const;

// Project pages under /portfolio/ sit behind a password (see #322, #365).
// Images on those pages are served from the www origin under this path, so
// the password gate covers them too; the site's Worker proxies them to the
// image Worker (workers/site.js, workers/portfolioImages.js).
export const GATED_IMAGE_PATH = "/portfolio/img";

// Opening a project in place on the home page (#324). The home page's
// portfolio cards link to /portfolio/<slug>?from=portfolio. A locked
// visit to that URL goes to /?unlock=<that URL>, query included, and on to it
// once the password is accepted, so the marker survives the round trip; the project page
// then sends the visitor back to the home page with ?project=<slug>, which
// opens the project in the portfolio section's article modal. The marker is
// also kept in localStorage under PORTFOLIO_RETURN_KEY, in case the visitor
// comes back by a link that drops the query.
export const PORTFOLIO_FROM_PARAM = "from";
export const PORTFOLIO_FROM_VALUE = "portfolio";
export const PORTFOLIO_PROJECT_PARAM = "project";
export const PORTFOLIO_RETURN_KEY = "portfolio-return";
