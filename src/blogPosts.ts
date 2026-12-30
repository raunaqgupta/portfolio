// The posts listed on the blog: published articles outside the categories
// that have pages of their own, newest first. Shared by the blog section on
// the home page and the in-card article view that opens its posts. Each post keeps
// its collection entry (so it can still be rendered) and adds `href`, the
// path of its own page at /blog/[slug].
import { getCollection } from "astro:content";
import { CATEGORIES, ROUTES } from "./constants";

const HIDDEN_CATEGORIES: string[] = [
  CATEGORIES.PORTFOLIO,
  CATEGORIES.RECIPE,
  CATEGORIES.POEM,
  CATEGORIES.AUDIO,
  CATEGORIES.COLLECTION,
  CATEGORIES.MICRO,
  CATEGORIES.PROJECT,
];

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
