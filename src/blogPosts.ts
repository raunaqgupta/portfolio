// The posts listed on the blog: published articles outside the categories
// that have pages of their own, newest first. Shared by the blog section on
// the home page and the article modal that opens its posts. Each post keeps
// its collection entry (so it can still be rendered) and adds `href`, the
// path of its own page at /blog/[slug].
import { getCollection } from "astro:content";
import { CATEGORIES, ROUTES } from "./constants";

// Poems, recipes, micro posts and audio notes are listed too, under the
// blog's Personal tab (#360).
const HIDDEN_CATEGORIES: string[] = [
  CATEGORIES.PORTFOLIO,
  CATEGORIES.COLLECTION,
  CATEGORIES.PROJECT,
];

/**
 * Whether a post goes under the blog's Personal tab: everything that isn't a
 * post (poems, recipes, micro posts, audio notes), and posts marked
 * `personal: true`. The rest are Technical.
 */
export function isPersonal(data: { category?: string; personal?: boolean }) {
  return data.personal === true || (data.category ?? CATEGORIES.POST) !== CATEGORIES.POST;
}

export async function getBlogPosts() {
  let posts: Awaited<ReturnType<typeof getCollection<"articles">>> = [];
  try {
    posts = await getCollection("articles", ({ data }) => {
      return data.internal !== true && !HIDDEN_CATEGORIES.includes(data.category ?? "");
    });
  } catch (error) {
    console.error("Error fetching blog posts:", error);
  }

  return posts
    .map((entry) => ({ entry, href: `${ROUTES.BLOG}/${entry.id}` }))
    .sort((a, b) => b.entry.data.date.getTime() - a.entry.data.date.getTime());
}
