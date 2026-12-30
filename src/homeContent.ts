// What the home page and its alternate (#407) both show.
import type { CardRowItem } from "@components/cardRow.astro";

export const HOME_DESCRIPTION =
  "Personal website of Raunaq Gupta - Design technologist with 10+ years of experience shipping enterprise web applications and developer tools.";

// Title, description and image from the live site's meta tags, or for a
// project with a page of its own here (/projects/[slug]), from that page.
export const projects: CardRowItem[] = [
  {
    title: "Somewhat Magical Jev Ball",
    description: "What if Jev was a seemingly all-knowing dark-colored sphere?",
    href: "https://somewhatmagicaljevball.com",
    image: "/projects/somewhatmagicaljevball.png",
    external: true,
  },
  {
    title: "Flux",
    description: "Building an internal forum using PlanetScale",
    href: "/projects/flux-planetscale",
    image: "/projects/flux.png",
  },
];

// 11/18/2026 becomes 11.18.2026, as in the design. Dates are written as
// days, which parse to midnight UTC, so read them back in UTC.
export const dotted = (date: Date) =>
  date
    .toLocaleDateString("en-US", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" })
    .replaceAll("/", ".");
