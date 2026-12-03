# Changelog

This file shows all changes made to the codebase in reverse chronological order. Each change has a title, severity, timestamp, heading, and description.

---

## Home Intro Card: Content Curves With the Grid in WebGL (Prototype)

**Severity:** Low  
**Timestamp:** 2026-12-03T18:45:00Z  
**Heading:** Interaction

**Description:**  
Prototype for #264. The home page intro card no longer gets #262's `matrix3d`; it's plain, flat HTML at rest. Once it has scrolled 2px from rest, it's swapped for a WebGL copy whose content curves with the grid's bowl warp: an image of the card captured ahead of time with `html-to-image` (SVG foreignObject, Cal Sans embedded, at 2× or the device pixel ratio if higher) on a mesh of ~40px cells moved by `bowlScale` from `bowl.ts`. The bend is the grid's displacement minus its displacement at the threshold, eased in over 16px, so the swap shows no jump either way. While the copy shows, the HTML stays in the DOM at `opacity: 0` with pointer events off. The Zdog logo ring is left out of the capture and its canvas is uploaded every frame to a second texture composited in the shader, so it keeps animating. One fixed canvas, between the grid and the page, draws every WebGL card (`BowlCard`'s new `gl` prop, `src/components/bowlGL.ts`). Captures run after load and fonts, on card resize and colour scheme change, and only once scrolling has stopped for 200ms. With reduced motion, or if WebGL or the capture fails, the card stays plain HTML and no WebGL context is created. The other bowl cards keep #262's corner warp.

---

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
