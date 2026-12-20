import { defineConfig, fontProviders } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import { transformerNotationHighlight } from "@shikijs/transformers";

import sentry from "@sentry/astro";

// https://astro.build/config
export default defineConfig({
  site: "https://www.raunaqgupta.com",
  prefetch: true,
  // Astro 7 defaults to 'jsx', which drops whitespace between inline
  // elements; keep the Astro 6 behaviour so text and links stay spaced.
  compressHTML: true,
  // The portfolio and blog lists are now sections of the home page; each
  // project and post keeps its own page at /portfolio/[slug] or /blog/[slug].
  redirects: {
    "/portfolio": "/#portfolio",
    "/blog": "/#blog",
  },
  integrations: [
    mdx(),
    sitemap({
      // Project pages sit behind a password (#322); keep them out.
      filter: (page) => !new URL(page).pathname.startsWith("/portfolio/"),
    }),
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
    // Astro 7 defaults to the Sätteri processor, which renders highlighted code
    // blocks as escaped text when MDX maps `pre` to a custom component. Keep
    // the remark/rehype pipeline the site was built on.
    processor: unified(),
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
      // The home page's type. Inter is a variable font: declare its whole
      // 100–900 range, so every weight in between (light dates, semi-bold
      // roles, bold titles) renders as itself rather than snapping to the
      // nearest declared weight (#360).
      provider: fontProviders.google(),
      name: "Inter",
      cssVariable: "--font-inter",
      weights: ["100 900"],
      styles: ["normal", "italic"],
    },
    {
      // Only the ⟐ that marks each entry in the home page's timeline: Inter
      // doesn't have it, and system fonts draw it differently or not at all.
      provider: fontProviders.google(),
      name: "Noto Sans Math",
      cssVariable: "--font-timeline-point",
      weights: [400],
      styles: ["normal"],
      fallbacks: [],
      options: { experimental: { glyphs: ["⟐"] } },
    },
  ],
});
