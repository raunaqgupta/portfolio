// Notes: the short posts (category "micro") in the home page's notes section
// (#404). Each has its own page at /blog/[slug]. A note that lists networks
// under `share` is also sent to them: it's published in /shared-posts.json
// (pages/shared-posts.json.ts), which the site's Worker reads and passes on to
// Buffer (workers/sharePosts.js).
import { getCollection, type CollectionEntry } from "astro:content";
import { CATEGORIES, ROUTES, SITE_URL } from "./constants";
import { truncateText } from "./utils";

type Article = CollectionEntry<"articles">;
export type Network = "linkedin" | "x";

/** Post length limits, as Buffer applies them; X's is for a free account. */
const LIMITS: Record<Network, number> = { linkedin: 3000, x: 280 };
const NETWORK_NAMES: Record<Network, string> = { linkedin: "LinkedIn", x: "X" };

export interface SharedPost {
  id: string;
  date: string;
  /** What each network gets; a network that isn't here gets nothing. */
  text: Partial<Record<Network, string>>;
  media: { type: "image" | "video"; url: string }[];
}

/** The published notes, newest first. */
export async function getNotes() {
  const notes = await getCollection(
    "articles",
    ({ data }) => data.category === CATEGORIES.MICRO && data.internal !== true && data.published !== false,
  );
  return notes
    .map((entry) => ({ entry, href: `${ROUTES.BLOG}/${entry.id}` }))
    .sort((a, b) => b.entry.data.date.getTime() - a.entry.data.date.getTime());
}

export function mediaType(src: string): "image" | "video" {
  return /\.(mp4|mov|m4v|webm)$/i.test(new URL(src, SITE_URL).pathname) ? "video" : "image";
}

/** The note's Markdown as the plain text a network shows. Line breaks are
 *  kept: the site shows them too (note.astro). */
export function plainText(markdown: string): string {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/<(https?:\/\/[^>\s]+)>/g, "$1")
    .replace(/\[([^\]]+)\]\((\S+?)\)/g, (_, text, url) => {
      const href = url.startsWith("/") ? SITE_URL + url : url;
      return text === url ? href : `${text} (${href})`;
    })
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
    .replace(/(?<![\w*])([*_])(?=\S)([^*_\n]+?)(?<=\S)\1(?![\w*])/g, "$2")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\\([\\`*_{}[\]()#+\-.!<>~|])/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** A post's length as X counts it: a link is 23, and emoji and most
 *  characters outside Latin scripts are 2. */
export function xLength(text: string): number {
  const links = /https?:\/\/[^\s)]+/g;
  let length = (text.match(links) ?? []).length * 23;
  for (const { segment } of new Intl.Segmenter("en").segment(text.replace(links, "").normalize("NFC"))) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(segment)) {
      length += 2;
      continue;
    }
    for (const character of segment) {
      const code = character.codePointAt(0)!;
      const single =
        code <= 4351 ||
        (code >= 8192 && code <= 8205) ||
        (code >= 8208 && code <= 8223) ||
        (code >= 8242 && code <= 8247);
      length += single ? 1 : 2;
    }
  }
  return length;
}

/** What to call a note where a name is needed, such as the browser tab: how it
 *  starts, or the title an older one has. Titles aren't shown. */
export function noteTitle(entry: Article): string {
  return entry.data.title || truncateText(plainText(entry.body ?? "").replace(/\s+/g, " "), 60);
}

/** What the Worker needs to share a note, or null for one that stays on the
 *  site. Throws, failing the build, for a note a network can't show as
 *  written, rather than cutting it off or leaving something out. */
export function sharedPost(entry: Article): SharedPost | null {
  const { share, x, media, date } = entry.data;
  if (!share.length) return null;

  const fail = (reason: string): never => {
    throw new Error(`The note "${entry.id}" can't be shared: ${reason}`);
  };
  const body = entry.body ?? "";
  if (entry.filePath?.endsWith(".mdx")) fail("use a .md file, not .mdx.");
  if (/^\s{0,3}(#{1,6}\s|```|~~~|\||>)/m.test(body) || /!\[/.test(body) || /<\/?[a-z][^>:]*>/i.test(body)) {
    fail("use only paragraphs, lists, links, bold and italics in its text. Images and videos go under `media`.");
  }

  const files = media.map(({ src }) => ({ type: mediaType(src), url: new URL(src, SITE_URL).href }));
  const videos = files.filter(({ type }) => type === "video").length;
  if (videos ? files.length > 1 : files.length > 4) fail("it can have up to 4 images, or 1 video.");

  const text: SharedPost["text"] = {};
  for (const network of share) {
    const value = network === "x" && x ? x.trim() : plainText(body);
    if (!value && !files.length) fail("it has no text or media.");
    const length = network === "x" ? xLength(value) : value.length;
    if (length > LIMITS[network]) {
      fail(
        `its text is ${length} characters and ${NETWORK_NAMES[network]} allows ${LIMITS[network]}.` +
          (network === "x" ? " Shorten it, or add a shorter version as `x`." : ""),
      );
    }
    text[network] = value;
  }
  return { id: entry.id, date: date.toISOString(), text, media: files };
}
