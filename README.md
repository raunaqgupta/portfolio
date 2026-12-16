# Dev Setup

1. Install nvm
2. Install npm (`nvm install node`)
3. Install dependencies (`npm install`)
4. Run dev server (`npm run dev`)

# Deploy

The site is a Cloudflare Worker with static assets (`wrangler.jsonc`, #364),
deployed by Workers Builds:

- Build command: `npm run build` (Astro writes `./dist`).
- Production: pushes to `master` run `npx wrangler deploy` and serve
  www.raunaqgupta.com.
- Previews: other branches run `npx wrangler versions upload` and get a preview
  at `<branch>-portfolio.raunaqgupta.workers.dev`.

Locally, `npm run build && npx wrangler dev` serves the built site with the
Worker, including the `/portfolio/img/*` proxy (`workers/site.js`).
