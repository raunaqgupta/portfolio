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

# Passwords for /portfolio/*

Project pages under `/portfolio/` need a password (#365, `workers/portfolioGate.js`).
Manage passwords with wrangler signed in (`npx wrangler login`):

```sh
npm run passwords -- add acme --expires 2027-01-31   # prints a generated password
npm run passwords -- list
npm run passwords -- revoke acme
```

Without a session, `/portfolio/*` redirects to `/?unlock=<page>`, which opens
the password dialog (`src/components/unlockModal.astro`). Add `--local` to work
on `wrangler dev`'s local KV. For `wrangler dev`, put
`AUTH_SECRET=<anything>` in `.dev.vars`. `/lock` ends your session.

# Favicons

The tab and home-screen icons in `public/` come from the logo in
[Figma](https://www.figma.com/design/TjXDgdP9cdhJqnONRDvsnO/Logo?node-id=7-25)
(#402). To change them, edit the path in `scripts/favicons.mjs` and run
`npm run favicons`.
