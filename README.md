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

# Notes, and sharing them on LinkedIn and X

A note is a short post in the home page's Notes section (#404): a `.md` file in
`src/content/articles/` with `category: micro`.

```md
---
date: 2026-12-23T18:30:00Z
category: micro
share: [linkedin, x]
x: An optional shorter version for X.
media:
  - src: https://photos.raunaqgupta.com/notes/cd-player.jpg
    alt: The CD player on a desktop
---
I rebuilt Muji's wall-mounted CD player as a Mac app.
```

- Notes have no title, on the site or when shared. Older ones have a `title`,
  which only names the browser tab.
- `share` lists where to send it. Without it, the note stays on the site.
- `x` is needed when the text is over X's 280 characters. The build fails
  without it, rather than cutting the text off.
- `media` takes up to 4 images, or 1 video. `alt` describes it for screen
  readers. A single image can have a `caption`, shown on the site only.
- A shared note's text can have paragraphs, lists, links, bold and italics.
  Networks get it as plain text, without the bold and italics.

Within 10 minutes of the note going live, the site's Worker
(`workers/sharePosts.js`) sends it to [Buffer](https://buffer.com), which posts
it. Each note goes out once: later edits only change the site. Notes dated more
than 7 days ago aren't sent.

This needs a Buffer account with LinkedIn and X connected, and an API key with
the scopes `account:read`, `posts:write`, `assets:read` and `assets:write`,
stored with `npx wrangler secret put BUFFER_API_KEY`. The `SHARED_POSTS` KV
namespace records what was sent. To send a note again, delete its key, such as
`x:2026-12-23-cd-player`.

# Favicons

The tab and home-screen icons in `public/` come from the logo in
[Figma](https://www.figma.com/design/TjXDgdP9cdhJqnONRDvsnO/Logo?node-id=7-25)
(#402). To change them, edit the path in `scripts/favicons.mjs` and run
`npm run favicons`.
