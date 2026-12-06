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
      // Project pages sit behind Cloudflare Access (#322); keep them out.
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
