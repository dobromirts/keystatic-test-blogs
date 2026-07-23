import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * The SEO fields every collection shares. Blog extends this with the
 * structured `release` block; whitepapers and pages use it as-is.
 */
const seoBase = {
  title: z.string().optional(),
  description: z.string().optional(),
  ogImage: z.string().nullable().optional(),
  noindex: z.boolean().default(false),
  canonicalUrl: z.string().nullable().optional(),
};

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    publishDate: z.coerce.date().optional(),
    updatedDate: z.coerce.date().nullable().optional(),
    draft: z.boolean().default(false),
    author: z.string().optional(),
    authorUrl: z.string().nullable().optional(),
    authorAvatar: z.string().nullable().optional(),
    heroImage: z.string().nullable().optional(),
    // Deliberately NOT a z.enum mirroring the Keystatic select: entries written
    // before `section` became a select carry values that are no longer options
    // (e.g. `dwadada`), and an enum would fail the whole build on them. The
    // index derives its filter from the values actually present, so legacy
    // values still show up until someone re-saves the entry.
    section: z.string().optional(),
    tags: z.array(z.string()).default([]),
    relatedPosts: z.array(z.string()).default([]),
    seo: z
      .object({
        ...seoBase,
        // fields.conditional serialises as { discriminant, value }.
        release: z
          .object({
            discriminant: z.boolean(),
            value: z
              .object({
                product: z.string().optional(),
                // Unquoted `26.1` in YAML parses as a number, so coerce these
                // version-ish fields rather than failing the whole entry.
                version: z.coerce.string().optional(),
                releaseLine: z.coerce.string().optional(),
                // YAML parses a bare YYYY-MM-DD into a Date, not a string.
                releaseDate: z.coerce.date().nullable().optional(),
                frameworks: z.array(z.string()).default([]),
                packageManager: z.string().optional(),
                packageName: z.string().optional(),
                installCommand: z.string().optional(),
                changelogUrl: z.string().nullable().optional(),
                docsUrl: z.string().nullable().optional(),
                newComponents: z.array(z.string()).default([]),
                newFeatures: z.array(z.string()).default([]),
                breakingChanges: z.boolean().default(false),
                breakingChangeSummary: z.string().optional(),
                minFrameworkVersion: z.string().optional(),
                tags: z.array(z.string()).default([]),
              })
              .nullable()
              .optional(),
          })
          .optional(),
      })
      .optional(),
  }),
});

const whitepapers = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/whitepapers' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    publishDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    topic: z.string().optional(),
    coverImage: z.string().nullable().optional(),
    // Path to the uploaded PDF under public/uploads/whitepapers.
    asset: z.string().nullable().optional(),
    pageCount: z.number().nullable().optional(),
    gated: z.boolean().default(true),
    tags: z.array(z.string()).default([]),
    seo: z.object(seoBase).optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    draft: z.boolean().default(false),
    updatedDate: z.coerce.date().nullable().optional(),
    seo: z.object(seoBase).optional(),
  }),
});

export const collections = { blog, whitepapers, pages };
