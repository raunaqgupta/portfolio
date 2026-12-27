import { z, defineCollection, reference } from "astro:content";
import {glob} from 'astro/loaders';

// An image or video URL: absolute, or a path on the site (a file in public/).
const mediaSource = z.string().regex(/^(https:\/\/|\/(?!\/))/, "Use an https:// URL or a path starting with /");

const articles = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/articles" }),
  schema: z.object({
    // Required, except on a note (category "micro").
    title: z.string().default(""),
    date: z.date(),
    category: z
      .enum(["recipe", "poem", "post", "micro", "audio", "portfolio", "collection", "project"])
      .optional(),
    internal: z.boolean().optional(),
    // Case study specific fields
    description: z.string().optional(),
    organization: z.string().optional(),
    product: z.string().optional(),
    collection: reference("articles").optional(),
    thumbnail: z.string().url().optional(),
    hero: z.string().url().optional(),
    published: z.boolean().optional(),
    // Collection specific fields
    name: z.string().optional(),
    caseStudies: z.array(reference("articles")).optional(),
    // Note specific fields (#404, src/notes.ts)
    // The networks to send the note to; without it, it stays on the site.
    share: z.array(z.enum(["linkedin", "x"])).default([]),
    // A shorter version for X, for a note over its 280 characters.
    x: z.string().optional(),
    // Up to 4 images, or 1 video, shown below the text. A caption shows under
    // a single image, on the site only.
    media: z.array(z.object({ src: mediaSource, alt: z.string(), caption: z.string().optional() })).default([]),
  }).superRefine((data, context) => {
    if (data.category === "micro") return;
    if (!data.title) {
      context.addIssue({ code: "custom", path: ["title"], message: "Only a note (category: micro) can go without a title." });
    }
    if (data.share.length || data.x || data.media.length) {
      context.addIssue({ code: "custom", path: ["share"], message: "Only a note (category: micro) can have share, x or media." });
    }
  }),
});

const jobs = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/jobs" }),
  schema: z.object({
    role: z.string(),
    organization: z.string(),
    from: z.date(),
    to: z.date().optional(),
    caseStudies: z.array(reference("articles")).optional(),
  }),
});

const education = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/education" }),
  schema: z.object({
    role: z.string(),
    organization: z.string(),
    from: z.date(),
    to: z.date().optional(),
  }),
});

export const collections = {
  articles,
  jobs,
  education,
};
