import { defineConfig, fontProviders } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { transformerNotationHighlight } from "@shikijs/transformers";

import sentry from "@sentry/astro";

// https://astro.build/config
export default defineConfig({
  site: "https://www.raunaqgupta.com",
  prefetch: true,
  // The portfolio list is now the home page's portfolio section; each
  // project keeps its own page at /portfolio/[slug].
  redirects: {
    "/portfolio": "/#portfolio",
  },
  integrations: [
    mdx(),
    sitemap(),
    sentry({
      project: "javascript-astro",
      org: "raunaq-gupta-mf",
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
  ],
  image: {
    layout: "constrained",
  },
  markdown: {
    syntaxHighlight: "shiki",
    shikiConfig: {
      themes: {
        light: "solarized-light",
        dark: "solarized-dark",
      },
      transformers: [transformerNotationHighlight()],
    },
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Cal Sans",
      cssVariable: "--font-cal-sans",
    },
    {
      // Card titles and wordmarks on the home page; italic for the resume
      // section's repeating rows, regular for its sheet's header, and thin
      // for the blog section's dates.
      provider: fontProviders.google(),
      name: "Inter",
      cssVariable: "--font-inter",
      weights: [100, 400, 900],
      styles: ["normal", "italic"],
    },
  ],
});
