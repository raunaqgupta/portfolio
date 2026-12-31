# Changelog

This file shows all changes made to the codebase in reverse chronological order. Each change has a title, severity, timestamp, heading, and description.

---

## Home Page: Steady Scrolling on iPad

**Severity:** High  
**Timestamp:** 2026-12-30T17:30:00-08:00  
**Heading:** Bug Fix

In Safari on iPad the home page opened on Blog, stopped short of a section and then jumped, and on a trackpad scrolled twice at once. The page no longer scrolls on any device: the carousel's script moves the slides, with a finger too, by one slide a swipe (#417). Safari's toolbar stays put as a result.

---

## Notes, Shared on LinkedIn and X

**Severity:** Medium  
**Timestamp:** 2026-12-24T07:30:00Z  
**Heading:** Feature

The home page has a Notes section with the short posts (category `micro`), one to a card in a row that scrolls sideways, shown without titles, which can now have images or a video. A note that lists networks under `share` is also sent to LinkedIn and X through Buffer, once, after it's live (#404). See the README.

---

## Favicon

**Severity:** Low  
**Timestamp:** 2026-12-20T07:00:00Z  
**Heading:** Design

The site has a favicon, made from the logo in Figma (Logo, node 7:25) by `npm run favicons`: black in light mode and white in dark mode, on a transparent background, plus a home-screen icon on white for iOS (#402).

---

## Home Page: Smaller Project Card Titles on Mobile

**Severity:** Low  
**Timestamp:** 2026-12-19T05:31:00Z  
**Heading:** Design

Project card titles are 16px instead of 18px on screens 700px wide and narrower, using exo-ds's `--exo-font-size-md` token (#398).

---

## Home Page: Project Card Locked and Unlocked States

**Severity:** Low  
**Timestamp:** 2026-12-19T05:10:00Z  
**Heading:** Design

Project cards follow their two Figma states (nodes 167:325 and 167:336). A locked card's artwork is whitened evenly, with the lock at the card's centre instead of before the title; an unlocked card, or one that never needed a password, keeps the white gradient and has no lock. Titles are 18px instead of 20px and sit 24px in from the artwork's edges, using exo-ds tokens (#396).

---

## Portfolio: No Links to Other Projects on a Project's Page

**Severity:** Low  
**Timestamp:** 2026-12-16T03:50:00Z  
**Heading:** Change

A project's page no longer links to other projects. The "Case study: …" and "Collection: …" links at the end of the case studies and the PlanetScale collection are gone, and the article modal no longer shows Previous project / Next project links (or fetches the neighbouring projects ahead) under a portfolio or side project. The collection pages' grids of their own case studies stay (#368).

---

## Portfolio: Project Pages Use Passwords Instead of Cloudflare Access

**Severity:** Medium  
**Timestamp:** 2026-12-16T02:00:00Z  
**Heading:** Feature

**Description:**  
The project pages under `/portfolio/` now ask for a password instead of a Cloudflare Access email PIN. The site's Worker checks every `/portfolio/*` request (pages, `_status.json` and images) for a session cookie, and without one sends the visitor to the home page as `/?unlock=<page>`, which opens a password dialog (exo-ds Modal) and goes on to that page once the password is accepted. A locked portfolio card on the home page opens the same dialog, and a correct password opens the project in place. The password is looked up in the `PASSWORDS` KV namespace by its SHA-256. Each password has a label naming who it was shared with, and optionally an expiry. A correct one sets an HMAC-signed, `HttpOnly` cookie for 30 days, or until the password expires if that's sooner. Revoking a password ends its sessions within a minute and leaves the others working. Attempts are limited to 10 a minute per IP, and each unlock is logged with its label. `npm run passwords -- add|list|revoke` manages passwords, and `/lock` ends a session. The lock badges now check `/portfolio/_status.json` only, and comments that described Access now describe the password gate (#365).

## Layout: Every Page Uses the Article Page Design

**Severity:** Medium  
**Timestamp:** 2026-12-11T16:30:00Z  
**Heading:** Design

**Description:**  
`/audio-samples`, `/collection/<slug>` and `/internal` were the last pages still on the old layout, with the logo-and-nav header and the footer with Substack and GitHub links. They now use the Figma article page chrome (node 84:324) like blog, portfolio and project pages: the ring artwork linking home at the top and the copyright-only footer. Since nothing uses the old layout anymore, its code is removed: `WideLayout`'s `articleChrome` prop (the article chrome is now its only layout), the `header.astro` component, the footer's `minimal` prop and its link row, and the unused Substack and GitHub icons (#352).

## Images: Viewer's Image Border No Longer Clipped

**Severity:** Low  
**Timestamp:** 2026-12-10T19:00:00Z  
**Heading:** Bug Fix

**Description:**  
In the image viewer (`modal.astro`), the image's rounded border was cut off at the top and bottom on wide screens. The image is limited to 100% of the viewer's content area, but those limits applied to the image alone, so its 1px border sat just outside the area and was hidden by its `overflow: hidden`. The image now counts its border toward the limits (`box-sizing: border-box`), so all four sides show and it still fits without scrolling. The viewer does the same with its own padding and border, which at phone widths had pushed its right edge off the screen (#347).

## Images: Gallery Images Open Expanded in the Article Modal

**Severity:** Medium  
**Timestamp:** 2026-12-10T18:00:00Z  
**Heading:** Interaction

**Description:**  
Clicking an image in a gallery now opens it in the image viewer wherever the gallery is shown. On the home page, projects open in the article modal, which loads each project's page and leaves out its image viewer and scripts, and the home page had no viewer of its own, so gallery images there showed a pointer but did nothing. The viewer (`modal.astro`) is now also on the home page, for images in the article modal's content (its new `scope` prop; pages keep `main`), and it handles clicks on the document instead of binding each image on load, so images put in later work too, with previous/next through the images of the project or post shown. It's found by its own class rather than as the page's first `dialog`, Escape closes only the viewer when it's open over the article modal, and it closes with the dialog its image came from. Gallery images can be focused with Tab and opened with Enter or Space, with a focus ring (#345).

## Projects: Flux Moves From the Portfolio

**Severity:** Low  
**Timestamp:** 2026-12-09T17:45:00Z  
**Heading:** Content

**Description:**  
Flux, the internal forum built to dogfood PlanetScale, is now a side project rather than a case study. It leaves the PlanetScale collection's case studies (and so the home page's portfolio section and its article modal), and gets a card in the home page's projects section after Somewhat Magical Jev Ball, with its hero image as `/projects/flux.png`. Having no site of its own, the card opens a page here: articles in the new `project` category are rendered at `/projects/<slug>` (`src/pages/projects/[...slug].astro`), laid out like a portfolio project page but public, not behind Cloudflare Access, and listed in the sitemap; they stay off the blog. Flux's content is unchanged apart from dropping its previous/next links through the PlanetScale case studies; the documentation case study's next link now goes to the observability collection, as Flux's did. The old `/portfolio/flux-planetscale` address is removed outright, with no redirect (#339).

## Portfolio: Database Monitoring Outcome and Role Details

**Severity:** Low  
**Timestamp:** 2026-12-09T17:00:00Z  
**Heading:** Content

**Description:**  
The Database Monitoring case study's TL;DR outcome now gives the beta launch, the 64% conversion to multi-year licenses within 3 months and the ~25 paying customers by Q1 2026, matching the Impact section. "My role and team" now lists what the author also owned (the UX demos at weekly design-partner check-ins, usage telemetry in Pendo with the product manager, and designing around engineering constraints) right after the opening paragraph, before the project timeline. The answered `TODO(#329)` comments are removed; new hidden ones ask for outcomes behind those bullets and optional newer Impact numbers (#329).

## Portfolio: Case Study Structure and Database Monitoring Restructure

**Severity:** Medium  
**Timestamp:** 2026-12-09T15:30:00Z  
**Heading:** Content

**Description:**  
Added `case-study-structure.md`, which defines the sections every case study uses (TL;DR, Problem and context, My role and team, Impact, Approach and research, Key design decisions, Beyond the team, Prototype, Reflection) and the rules for placeholders, plus `case-study-template.mdx`, a copyable skeleton. The Database Monitoring case study (`dbmon.mdx`) is reorganised into that structure with all existing text, images, quotes and numbers kept. Gaps that need the author's input (actual impact numbers, research method, trade-offs, AI trust and evaluation, adoption beyond the team, reflection) are marked with hidden `TODO(#329)` MDX comments, which don't render on the site (#329).

## Resume: Sheet Scrolls With the Page, Without a Header

**Severity:** Low  
**Timestamp:** 2026-12-09T14:30:00Z  
**Heading:** Interaction

**Description:**  
The resume sheet on the home page no longer has the header that stuck to the top of the viewport, with the "Résumé" tab at its top left and the "Download PDF" button at its top right; the sheet starts straight with the resume, with no gap where the header was. The sheet also no longer halts 64px below the viewport's top with the resume scrolling inside it: script stopped clipping what rose above that point, so the whole sheet keeps moving up with the page and scrolls off the top like any other content. The rows behind it, the sheet's fade-in and its bend with the grid are unchanged, and a link to `/#resume` still lands with the sheet's top 64px down. "Experience" and "Education" are now `h2`s, since the sheet's `h2` title is gone. The unused download icon is removed (#336).

## Portfolio: Projects Open in Place After Sign-In

**Severity:** Medium  
**Timestamp:** 2026-12-06T23:45:00Z  
**Heading:** Interaction

**Description:**  
A visitor who asked for access to a project from the home page's portfolio section was sent, once approved, to the standalone `/portfolio/<slug>` page, with no way on to the other projects. The home page's portfolio cards now link to `/portfolio/<slug>?from=portfolio`; Cloudflare Access keeps that URL, query included, as where to return after sign-in or approval, and the project page sends marked visits back to `/?project=<slug>`, which opens the project in the article modal over the portfolio section. A card clicked while signed out also remembers the project in localStorage for a week, in case the visitor comes back by a link without the query. Signed-in visitors' cards open their project in place too: the modal fetches `/portfolio/<slug>/` with the Access cookie and shows its content (and the styles it needs that the home page lacks), so no project content is in the public home page's HTML. The modal shows the project's URL, so it can be shared and Back closes it; it has previous and next project links in the cards' order, and closing it returns to the card of the project last shown. If the fetch is refused (signed out after all), the visitor is sent to the project page instead, so Access can ask them to sign in. Direct visits to a project page without the marker are unchanged (#324).

## Resume: "résumé" Rows Fixed to the Viewport

**Severity:** Low  
**Timestamp:** 2026-12-03T18:20:00Z  
**Heading:** Bug Fix

**Description:**  
During the scroll from the portfolio showcase to the resume, the outlined "résumé" rows behind the resume sheet started at the resume section's top, about half way down the viewport, because their backdrop was sticky inside the section. With script, the backdrop is now fixed to the viewport, like the grid background, and sits behind the page's content, so the rows fill the viewport from its top as they slide in. Script clips the backdrop below the section's end so it doesn't show behind the blog, and, with reduced motion, above the section's top too, as before. The rows' sizes, timing and drift are unchanged, and without JavaScript the backdrop stays sticky (#315).

## Articles and Portfolio Pages: Figma Header and Footer

**Severity:** Low  
**Timestamp:** 2026-12-01T07:15:00Z  
**Heading:** Design

**Description:**  
Blog post pages (and internal posts) and individual portfolio pages (`/portfolio/<slug>`) take the header and footer from the Figma article page (node 84:324): the 64px "Raunaq Gupta" ring artwork, linking home, sits centred at the top in place of the header and nav, 64px from the top of the page and from the content; the footer is centred and shows only the copyright (`<Footer minimal />`), 64px below the content. Under 700px these gaps are 48px. The artwork header is a shared `ArtworkHeader` component; `WideLayout` gets an opt-in `articleChrome` prop (off by default) that portfolio pages turn on, so `/collection/<slug>`, `/internal` and `/audio-samples` are unchanged. The pages' content (column, Hero, type, date, title and body) and the home page's article modal are unchanged. `Prose`'s missing closing brace is also fixed (#309).

## Blog: Enters Earlier on Desktop, With the Resume Sheet Half Way Up

**Severity:** Low  
**Timestamp:** 2026-12-01T00:45:00Z  
**Heading:** Interaction

**Description:**  
On desktop (wider than 700px), the home page blog now starts rising into the viewport once the resume sheet's bottom is half way up the viewport, matching the sheet's own earlier entry, instead of a full viewport after the sheet has left. The space the resume section keeps below the sheet, while the "résumé" rows drift off, is half a viewport there instead of a full one. Mobile and reduced motion are unchanged, and `/#resume` and `/#blog` still land where they did (#308).

## Resume: Sheet Enters Earlier on Desktop

**Severity:** Low  
**Timestamp:** 2026-11-30T23:30:00Z  
**Heading:** Interaction

**Description:**  
On desktop (wider than 700px), the home page resume sheet now starts rising into the viewport once the showcase before it is half way up the viewport, the same point the "résumé" rows set off, instead of only once the showcase has fully left. The empty lead above the sheet is half a viewport tall there instead of a full one, and the section's scroll margin follows it, so `/#resume` still lands on the sheet at its stop. Mobile is unchanged (#306).

## Showcase: Swipe Sideways Between Cards on Touch Screens

**Severity:** Low  
**Timestamp:** 2026-11-30T23:00:00Z  
**Heading:** Interaction

**Description:**  
On touch screens, a horizontal swipe across the pinned home page showcase moves it one card: left for the next, right for the previous. The gesture's axis locks after 10px, so a diagonal swipe moves at most one card and vertical swipes still scroll the page; swipes under 40px are ignored. The row uses `touch-action: pan-y pinch-zoom`, cancels touchmove only once a gesture locks horizontal, and jumps instantly instead of animating when the visitor prefers reduced motion. A swipe never also fires the card click from #301, so tapping an off-centre card still centres it (#303).

---

## Showcase: Off-centre Cards Are Clickable

**Severity:** Low  
**Timestamp:** 2026-11-30T21:45:00Z  
**Heading:** Interaction

**Description:**  
Clicking a visible off-centre card in the home page showcase (or pressing Enter/Space on it) now centres it, using the same scroll-driven transition as scrolling and tabbing; smooth unless the visitor prefers reduced motion. The click doesn't open the card; once centred it opens as before. Off-centre cards show a pointer cursor and are labelled "Show <title>" (#301).

## Codebase Reorganization: Moved Files from .ai to src

**Severity:** Low  
**Timestamp:** 2026-01-23T14:20:00Z  
**Heading:** Project Structure

**Description:**  
Moved all files from `src/.ai/` directory directly to `src/` directory. Renamed `IMPROVEMENTS.md` to `issues.md` and updated file formats. Updated all import paths to reflect new file locations. Deleted `.ai` folder.

---

## TypeScript: Enhanced Type Safety

**Severity:** Medium  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** TypeScript Improvements

**Description:**  
Created comprehensive type definitions in `types.ts` for Breadcrumb, Action, SEOProps, and PageProps. Added TypeScript interfaces to all layout and page components. Enhanced tsconfig.json with stricter settings: enabled strict mode, noUnusedLocals, noUnusedParameters, and noImplicitReturns.

---

## Code Quality: Created Utility Functions and Constants

**Severity:** Medium  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Code Quality

**Description:**  
Created `utils.ts` with utility functions: `formatDate()` for consistent date formatting, `getCanonicalUrl()` for generating canonical URLs, `truncateText()` for text truncation, and `getDescription()` for smart description generation. Created `constants.ts` with site-wide constants including routes, URLs, categories, and date formats. This eliminates magic strings and code duplication.

---

## Error Handling: Added Comprehensive Error Handling

**Severity:** High  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Error Handling

**Description:**  
Added try-catch blocks around all `getCollection` calls throughout the codebase. Added null checks for entries and redirect to 404 page when entry is missing. Added error handling for collection article lookups with fallback values. All errors are logged with console.error for debugging.

---

## Code Quality: Removed Commented Code

**Severity:** Low  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Code Quality

**Description:**  
Removed all commented-out code including: breadcrumbs code in WideLayout.astro, category filter code in blog.astro, and case studies display code in resume.astro. Cleaned up codebase for better maintainability.

---

## Accessibility: Enabled Breadcrumbs and Added Alt Text

**Severity:** Medium  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Accessibility Improvements

**Description:**  
Uncommented and enabled breadcrumbs component in WideLayout.astro. Breadcrumbs now display on all pages that provide them. Added descriptive alt text to all gallery images in gallery.astro component. Added `loading="lazy"` attribute for performance.

---

## SEO: Comprehensive SEO Enhancements

**Severity:** High  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** SEO Enhancements

**Description:**  
Enhanced head.astro component with support for dynamic meta descriptions, Open Graph tags (title, description, image, type, site_name), Twitter Card meta tags, canonical URLs, and article-specific meta tags (published_time, modified_time, author). Updated all pages to pass SEO metadata to layouts. Dynamic descriptions are generated from content when not provided. Proper canonical URLs added for all pages. Article type set for blog posts and case studies.

---

## Bug Fix: Fixed Broken HTML Attribute

**Severity:** High  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Critical Bug Fixes

**Description:**  
Fixed malformed `id` attribute in portfolio.astro (line 35) that contained a newline character. Changed from `id="\n      work-experience"` to `id="work-experience"`.

---

## Bug Fix: Added Missing Alt Text to Gallery Images

**Severity:** High  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Critical Bug Fixes

**Description:**  
Added missing alt text to gallery images in gallery.astro component. Gallery images now have descriptive alt text (e.g., "Gallery image 1", "Gallery image 2") for accessibility compliance. Also added `loading="lazy"` attribute for performance.

---

## Bug Fix: Fixed Button Event Handler

**Severity:** High  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Critical Bug Fixes

**Description:**  
Fixed incorrect button event handler in button.astro. Changed from `onclick={url}` (which is invalid) to `data-action={url}` with `type="button"` attribute. This ensures proper button behavior and accessibility.

---

## Bug Fix: Fixed Invalid HTML Attribute

**Severity:** High  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Critical Bug Fixes

**Description:**  
Removed invalid `closedby="any"` attribute from `<dialog>` element in modal.astro. This attribute is not part of the HTML specification and was causing validation errors.

---

## Bug Fix: Removed Debug Code

**Severity:** Medium  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** Critical Bug Fixes

**Description:**  
Removed `console.log("Next button clicked")` debug statement from modal.astro component. Debug code should not be present in production builds.

---

## UI/UX: Enhanced 404 Page

**Severity:** Low  
**Timestamp:** 2026-01-23T14:16:00Z  
**Heading:** UI/UX Enhancements

**Description:**  
Enhanced 404.astro page with better structure, proper SEO metadata, robots noindex tag, and a link back to home page. Improved user experience for error pages.
