import { config, fields, collection } from '@keystatic/core';
import { block, inline, repeating, wrapper } from '@keystatic/core/content-components';
import * as preview from './src/keystatic/previews';
// Written by the `uploadsManifest` integration in astro.config.mjs on every dev
// start and build — Keystatic has no media library, so this is what lets an
// author pick an image that is already in public/uploads.
import uploads from './src/keystatic/uploads.json';

const existingImageOptions: { label: string; value: string }[] = (uploads as string[]).length
  ? (uploads as string[]).map((src) => ({ label: src.replace('/uploads/', ''), value: src }))
  : [{ label: 'No images uploaded yet', value: '' }];

/**
 * Keystatic configuration.
 *
 * - storage `local` writes straight to the file system (great for a POC).
 *   Switch to `github` mode to get the branch + Pull Request workflow.
 * - The `content` MDX field registers "content components" so a marketing
 *   editor can INSERT our custom Astro / Ignite UI components from a menu,
 *   fill in a small form, and never see raw MDX.
 * - Every component carries a `ContentView`, so the block editor shows the
 *   component rendered live (real `<igc-*>` custom elements) instead of a
 *   generic placeholder. See `src/keystatic/previews.tsx`.
 *
 * This file is `.tsx` because those previews are JSX.
 */
/**
 * The shared MDX editor: image handling plus the full content-component
 * palette. Defined once and reused by every collection so an author gets the
 * same insert menu whether they are writing a post, a page or a whitepaper —
 * Keystatic fields are plain descriptors, so sharing one instance is safe.
 */
const contentField = fields.mdx({
  label: 'Content',
  options: {
    // Without this, editor-inserted images are written next to the
    // entry and referenced relatively (`![](foo.gif)`), which Astro
    // tries to resolve as an ESM import and the build fails. Sending
    // them to public/ makes them plain static assets.
    //
    // Do NOT set `image: false` to force authors onto the Figure block:
    // Keystatic then cannot represent `![](…)` at all, and opening +
    // saving any older entry silently strips its images. Verified.
    image: { directory: 'public/uploads', publicPath: '/uploads/' },
  },
  components: {
    // --- Docs components from the igniteui-astro-components package ---
    Badge: inline({
      label: 'Badge',
      description: 'Status pill (igc-badge) for headings and inline text.',
      ContentView: preview.BadgePreview,
      schema: {
        variant: fields.select({
          label: 'Variant',
          options: [
            { label: 'Preview', value: 'preview' },
            { label: 'New', value: 'new' },
            { label: 'Updated', value: 'updated' },
            { label: 'Premium', value: 'premium' },
            { label: 'Open Source', value: 'opensource' },
          ],
          defaultValue: 'new',
        }),
      },
    }),
    DocsAside: wrapper({
      label: 'Callout (DocsAside)',
      description: 'Note / info / warning callout.',
      ContentView: preview.DocsAsidePreview,
      schema: {
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Note', value: 'note' },
            { label: 'Info', value: 'info' },
            { label: 'Warning', value: 'warning' },
          ],
          defaultValue: 'note',
        }),
        title: fields.text({ label: 'Custom title (optional)' }),
      },
    }),
    PlatformBlock: wrapper({
      label: 'Platform block',
      description: 'Content shown only for the listed platforms.',
      ContentView: preview.PlatformBlockPreview,
      schema: {
        for: fields.text({
          label: 'Platforms (comma separated, e.g. "React, Angular")',
          defaultValue: 'React',
        }),
      },
    }),
    ApiLink: inline({
      label: 'API link',
      description: 'Inline link to a symbol in the API reference.',
      ContentView: preview.ApiLinkPreview,
      schema: {
        type: fields.text({ label: 'Type / symbol', defaultValue: 'Rating' }),
        member: fields.text({ label: 'Member (optional)' }),
        label: fields.text({ label: 'Custom label (optional)' }),
      },
    }),
    ApiRef: block({
      label: 'API references list',
      description: 'The "API References" list at the end of a topic.',
      ContentView: preview.ApiRefPreview,
      schema: {
        types: fields.array(fields.text({ label: 'Type' }), { label: 'Types' }),
        kind: fields.select({
          label: 'Kind',
          options: [
            { label: 'Class', value: 'class' },
            { label: 'Interface', value: 'interface' },
            { label: 'Enum', value: 'enum' },
            { label: 'Type', value: 'type' },
          ],
          defaultValue: 'class',
        }),
        pkg: fields.text({ label: 'Package key', defaultValue: 'core' }),
      },
    }),
    Sample: block({
      label: 'Live sample',
      description: 'Embedded runnable demo with code tabs.',
      ContentView: preview.SamplePreview,
      schema: {
        src: fields.text({ label: 'Sample path', defaultValue: '/inputs/rating/basic' }),
        height: fields.integer({ label: 'Height (px)', defaultValue: 400 }),
        alt: fields.text({ label: 'Accessible title' }),
      },
    }),

    // --- Ignite UI Web Components (igniteui-webcomponents) ---
    IgcRating: block({
      label: 'Rating (igc-rating)',
      ContentView: preview.RatingPreview,
      schema: {
        label: fields.text({ label: 'Label', defaultValue: 'Rating' }),
        value: fields.integer({ label: 'Value', defaultValue: 3 }),
        max: fields.integer({ label: 'Max', defaultValue: 5 }),
      },
    }),
    ProductCard: wrapper({
      label: 'Card (igc-card)',
      description: 'Card with header, body and a call-to-action button.',
      ContentView: preview.ProductCardPreview,
      schema: {
        heading: fields.text({ label: 'Heading', defaultValue: 'Ignite UI' }),
        subtitle: fields.text({ label: 'Subtitle', defaultValue: 'Web Components' }),
        cta: fields.text({ label: 'Button label', defaultValue: 'Learn more' }),
        href: fields.text({ label: 'Button link', defaultValue: '#' }),
      },
    }),
    Figure: block({
      // Named so it clearly outranks the built-in "Image" item, which
      // sits next to it in the block menu and has no width control.
      label: 'Image — set width, alignment & caption',
      description: 'Use this instead of "Image" whenever you need to resize.',
      ContentView: preview.FigurePreview,
      schema: {
        // Two ways in: upload a new file, or reuse one already in
        // public/uploads (Keystatic has no media library of its own).
        source: fields.conditional(
          fields.select({
            label: 'Image source',
            options: [
              { label: 'Choose an existing image', value: 'existing' },
              { label: 'Upload a new image', value: 'upload' },
            ],
            defaultValue: 'existing',
          }),
          {
            existing: fields.select({
              label: 'Existing image',
              options: existingImageOptions,
              defaultValue: existingImageOptions[0]!.value,
            }),
            upload: fields.image({
              label: 'Upload',
              directory: 'public/uploads',
              publicPath: '/uploads/',
            }),
          },
        ),
        alt: fields.text({
          label: 'Alt text',
          description: 'Describe the image for screen readers and search engines.',
        }),
        size: fields.select({
          label: 'Display width',
          options: [
            { label: 'Small (320px)', value: 'small' },
            { label: 'Medium (640px)', value: 'medium' },
            { label: 'Large (960px)', value: 'large' },
            { label: 'Full width', value: 'full' },
          ],
          defaultValue: 'large',
        }),
        customWidth: fields.integer({
          label: 'Custom width in pixels',
          description: 'Overrides the preset above. Leave empty to use the preset.',
        }),
        align: fields.select({
          label: 'Alignment',
          options: [
            { label: 'Left', value: 'left' },
            { label: 'Center', value: 'center' },
            { label: 'Right', value: 'right' },
          ],
          defaultValue: 'center',
        }),
        caption: fields.text({ label: 'Caption (optional)' }),
      },
    }),
    Chip: inline({
      label: 'Chip (igc-chip)',
      ContentView: preview.ChipPreview,
      schema: {
        label: fields.text({ label: 'Label', defaultValue: 'Beta' }),
        variant: fields.select({
          label: 'Variant',
          options: [
            { label: 'Primary', value: 'primary' },
            { label: 'Info', value: 'info' },
            { label: 'Success', value: 'success' },
            { label: 'Warning', value: 'warning' },
            { label: 'Danger', value: 'danger' },
          ],
          defaultValue: 'primary',
        }),
      },
    }),
    AuthorCard: wrapper({
      label: 'Author card (igc-avatar)',
      description: 'Byline with avatar and topic chips.',
      ContentView: preview.AuthorCardPreview,
      schema: {
        name: fields.text({ label: 'Name', defaultValue: 'Jane Doe' }),
        role: fields.text({ label: 'Role', defaultValue: 'Developer Advocate' }),
        src: fields.image({
          label: 'Avatar image (optional)',
          directory: 'public/uploads',
          publicPath: '/uploads/',
        }),
        shape: fields.select({
          label: 'Avatar shape',
          options: [
            { label: 'Circle', value: 'circle' },
            { label: 'Rounded', value: 'rounded' },
            { label: 'Square', value: 'square' },
          ],
          defaultValue: 'circle',
        }),
        tags: fields.text({ label: 'Tags (comma separated)', defaultValue: 'Web Components' }),
      },
    }),
    Faq: wrapper({
      label: 'FAQ item (igc-expansion-panel)',
      ContentView: preview.FaqPreview,
      schema: {
        question: fields.text({ label: 'Question', defaultValue: 'How do I get started?' }),
        hint: fields.text({ label: 'Subtitle (optional)' }),
        open: fields.checkbox({ label: 'Expanded by default', defaultValue: false }),
      },
    }),
    ProgressMeter: block({
      label: 'Progress meter (igc-linear/circular-progress)',
      ContentView: preview.ProgressMeterPreview,
      schema: {
        label: fields.text({ label: 'Label', defaultValue: 'Coverage' }),
        value: fields.integer({ label: 'Value', defaultValue: 75 }),
        max: fields.integer({ label: 'Max', defaultValue: 100 }),
        type: fields.select({
          label: 'Shape',
          options: [
            { label: 'Linear', value: 'linear' },
            { label: 'Circular', value: 'circular' },
          ],
          defaultValue: 'linear',
        }),
        variant: fields.select({
          label: 'Variant',
          options: [
            { label: 'Primary', value: 'primary' },
            { label: 'Info', value: 'info' },
            { label: 'Success', value: 'success' },
            { label: 'Warning', value: 'warning' },
            { label: 'Danger', value: 'danger' },
          ],
          defaultValue: 'primary',
        }),
        striped: fields.checkbox({ label: 'Striped', defaultValue: false }),
      },
    }),
    Divider: block({
      label: 'Divider (igc-divider)',
      ContentView: preview.DividerPreview,
      schema: {
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Solid', value: 'solid' },
            { label: 'Dashed', value: 'dashed' },
          ],
          defaultValue: 'solid',
        }),
        middle: fields.checkbox({ label: 'Inset', defaultValue: false }),
      },
    }),
    Tabs: repeating({
      label: 'Tabs (igc-tabs)',
      description: 'A tab set. Add one "Tab" block per panel.',
      children: ['Tab'],
      validation: { children: { min: 1 } },
      ContentView: preview.TabsPreview,
      schema: {
        alignment: fields.select({
          label: 'Alignment',
          options: [
            { label: 'Start', value: 'start' },
            { label: 'Center', value: 'center' },
            { label: 'End', value: 'end' },
            { label: 'Justify', value: 'justify' },
          ],
          defaultValue: 'start',
        }),
      },
    }),
    Columns: repeating({
      label: 'Columns',
      description: 'Side-by-side layout with hand-authored cells. Add one "Column" per cell.',
      children: ['Column'],
      // The layout list tops out at four cells, so the validation does too —
      // a fifth Column would silently fall outside the grid template.
      validation: { children: { min: 2, max: 4 } },
      ContentView: preview.ColumnsPreview,
      schema: {
        layout: fields.select({
          label: 'Layout',
          description: 'Pick a ratio with as many parts as you have Columns.',
          options: [
            { label: 'Two equal (50 / 50)', value: '50-50' },
            { label: 'Narrow + wide (33 / 67)', value: '33-67' },
            { label: 'Wide + narrow (67 / 33)', value: '67-33' },
            { label: 'Sidebar + wide (25 / 75)', value: '25-75' },
            { label: 'Wide + sidebar (75 / 25)', value: '75-25' },
            { label: 'Three equal (33 / 33 / 33)', value: '33-33-33' },
            { label: 'Narrow + wide + narrow (25 / 50 / 25)', value: '25-50-25' },
            { label: 'Four equal (25 / 25 / 25 / 25)', value: '25-25-25-25' },
          ],
          defaultValue: '50-50',
        }),
        align: fields.select({
          label: 'Vertical alignment',
          options: [
            { label: 'Top', value: 'start' },
            { label: 'Middle', value: 'center' },
            { label: 'Equal height', value: 'stretch' },
          ],
          defaultValue: 'start',
        }),
        gap: fields.select({
          label: 'Gap',
          options: [
            { label: 'Small', value: 'sm' },
            { label: 'Medium', value: 'md' },
            { label: 'Large', value: 'lg' },
          ],
          defaultValue: 'md',
        }),
      },
    }),
    Column: wrapper({
      label: 'Column',
      forSpecificLocations: true,
      ContentView: preview.ColumnPreview,
      schema: {},
    }),
    /**
     * Grid is the "many uniform cells" case Columns cannot cover: Columns caps
     * at four hand-placed cells with a fixed ratio, whereas a Grid holds an
     * arbitrary number of equal cells that reflow. Use Columns for editorial
     * side-by-side prose, Grid for card walls, feature lists and stat rows.
     */
    Grid: repeating({
      label: 'Grid',
      description: 'Equal-width cells that wrap. Add one "Grid cell" per item.',
      children: ['GridCell'],
      validation: { children: { min: 2, max: 12 } },
      ContentView: preview.GridPreview,
      schema: {
        columns: fields.select({
          label: 'Columns',
          description: 'On wide screens. Always collapses on smaller ones.',
          options: [
            { label: 'Two', value: '2' },
            { label: 'Three', value: '3' },
            { label: 'Four', value: '4' },
          ],
          defaultValue: '3',
        }),
        gap: fields.select({
          label: 'Gap',
          options: [
            { label: 'Small', value: 'sm' },
            { label: 'Medium', value: 'md' },
            { label: 'Large', value: 'lg' },
          ],
          defaultValue: 'md',
        }),
        variant: fields.select({
          label: 'Cell style',
          options: [
            { label: 'Plain', value: 'plain' },
            { label: 'Card (panel + border)', value: 'card' },
          ],
          defaultValue: 'plain',
        }),
      },
    }),
    GridCell: wrapper({
      label: 'Grid cell',
      forSpecificLocations: true,
      ContentView: preview.GridCellPreview,
      schema: {},
    }),
    /**
     * Bento extends Grid with per-cell spans: where Grid is strictly equal
     * cells, a Bento tile can claim extra columns or rows, so authors can build
     * a dashboard-style arrangement with a hero tile. Each cell is a "Bento
     * tile" carrying its own span settings.
     */
    Bento: repeating({
      label: 'Bento',
      description: 'Uniform grid where tiles can span columns/rows. Add "Bento tile"s.',
      children: ['BentoItem'],
      validation: { children: { min: 2, max: 12 } },
      ContentView: preview.BentoPreview,
      schema: {
        columns: fields.select({
          label: 'Columns',
          description: 'Base column count on wide screens.',
          options: [
            { label: 'Three', value: '3' },
            { label: 'Four', value: '4' },
            { label: 'Six', value: '6' },
          ],
          defaultValue: '4',
        }),
        gap: fields.select({
          label: 'Gap',
          options: [
            { label: 'Small', value: 'sm' },
            { label: 'Medium', value: 'md' },
            { label: 'Large', value: 'lg' },
          ],
          defaultValue: 'md',
        }),
      },
    }),
    BentoItem: wrapper({
      label: 'Bento tile',
      forSpecificLocations: true,
      ContentView: preview.BentoItemPreview,
      schema: {
        colSpan: fields.select({
          label: 'Column span',
          options: [
            { label: '1 column', value: '1' },
            { label: '2 columns', value: '2' },
            { label: '3 columns', value: '3' },
          ],
          defaultValue: '1',
        }),
        rowSpan: fields.select({
          label: 'Row span',
          options: [
            { label: '1 row', value: '1' },
            { label: '2 rows (tall)', value: '2' },
          ],
          defaultValue: '1',
        }),
        feature: fields.checkbox({
          label: 'Feature tile (accent emphasis)',
          defaultValue: false,
        }),
      },
    }),
    Tab: wrapper({
      label: 'Tab',
      forSpecificLocations: true,
      ContentView: preview.TabPreview,
      schema: {
        label: fields.text({ label: 'Tab label', defaultValue: 'Overview' }),
        selected: fields.checkbox({ label: 'Selected by default', defaultValue: false }),
      },
    }),
  },
});

export default config({
  storage: {
    // GitHub storage: the Admin UI logs in with GitHub and writes edits as
    // commits/PRs to this repo. Requires a Keystatic GitHub App — visit
    // /keystatic on the deployed site to create it, then set these env vars
    // (in Vercel): KEYSTATIC_GITHUB_CLIENT_ID, KEYSTATIC_GITHUB_CLIENT_SECRET,
    // KEYSTATIC_SECRET. For local filesystem editing instead, use kind: 'local'.
    kind: 'github',
    repo: { owner: 'dobromirts', name: 'keystatic-test-blogs' },
  },
  ui: {
    brand: { name: 'Ignite UI — Keystatic POC' },
  },
  collections: {
    blog: collection({
      label: 'Blog',
      slugField: 'title',
      path: 'src/content/blog/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      // The collection list shows only the slug by default. Surfacing section
      // and publish date makes the admin list legible at a glance — it is the
      // closest Keystatic gets to the faceted view on /blog, since the list UI
      // has no filtering of its own.
      columns: ['title', 'section', 'publishDate'],
      // Adds a "Preview" button to the entry toolbar that opens the real
      // rendered Astro page. The in-editor ContentViews show the components
      // live while writing; this is the final, fully-styled page.
      previewUrl: '/blog/{slug}',
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        description: fields.text({ label: 'Description', multiline: true }),
        publishDate: fields.date({ label: 'Publish date' }),
        updatedDate: fields.date({ label: 'Last updated' }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        author: fields.text({ label: 'Author', defaultValue: 'Infragistics' }),
        authorUrl: fields.url({ label: 'Author profile URL' }),
        authorAvatar: fields.image({
          label: 'Author avatar',
          directory: 'public/uploads',
          publicPath: '/uploads/',
        }),
        heroImage: fields.image({
          label: 'Hero image',
          description: 'Shown in the post header band.',
          directory: 'public/uploads',
          publicPath: '/uploads/',
        }),
        // A closed list, not free text: the blog index builds its category
        // filter from this value, and free text meant every author invented a
        // new category (and a new pill in the filter bar). Edit the options
        // here to change the taxonomy — the index picks them up automatically.
        section: fields.select({
          label: 'Section',
          description: 'Category — drives the blog index filter and article:section.',
          options: [
            { label: 'Uncategorized', value: 'Uncategorized' },
            { label: 'Ignite UI CLI', value: 'Ignite UI CLI' },
            { label: 'Infragistics Ultimate', value: 'Infragistics Ultimate' },
            { label: 'Ignite UI', value: 'Ignite UI' },
            { label: 'App Builder', value: 'App Builder' },
            { label: 'Product Releases', value: 'Product Releases' },
            { label: 'Tutorials', value: 'Tutorials' },
            { label: 'Company News', value: 'Company News' },
          ],
          defaultValue: 'Uncategorized',
        }),
        tags: fields.array(fields.text({ label: 'Tag' }), {
          label: 'Tags',
          description: 'Emitted as article:tag and JSON-LD keywords.',
        }),
        relatedPosts: fields.array(
          fields.relationship({ label: 'Post', collection: 'blog' }),
          {
            label: 'Related articles',
            description:
              'Shown as cards at the end of the post. Leave empty to fall back to posts sharing a tag.',
          },
        ),
        seo: fields.object(
          {
            title: fields.text({ label: 'SEO title' }),
            description: fields.text({ label: 'SEO description', multiline: true }),
            ogImage: fields.image({
              label: 'Open Graph image',
              description: 'Upload an image — it is written to public/uploads.',
              directory: 'public/uploads',
              publicPath: '/uploads/',
            }),
            noindex: fields.checkbox({ label: 'Hide from search engines (noindex)', defaultValue: false }),
            canonicalUrl: fields.url({
              label: 'Canonical URL',
              description: 'Set when this post duplicates content published elsewhere.',
            }),
            // Structured release metadata. Hidden until the author ticks the
            // box, so ordinary posts keep a short SEO panel.
            release: fields.conditional(
              fields.checkbox({
                label: 'This is a product release post',
                description: 'Adds structured release metadata (JSON-LD + metadata block).',
                defaultValue: false,
              }),
              {
                false: fields.empty(),
                true: fields.object({
                  product: fields.text({ label: 'Product', defaultValue: 'Ignite UI CLI' }),
                  version: fields.text({ label: 'Version' }),
                  releaseLine: fields.text({ label: 'Release line', description: 'e.g. 15.0.0-15.4.1' }),
                  releaseDate: fields.date({ label: 'Release date' }),
                  frameworks: fields.multiselect({
                    label: 'Frameworks',
                    options: [
                      { label: 'Angular', value: 'Angular' },
                      { label: 'React', value: 'React' },
                      { label: 'Web Components', value: 'Web Components' },
                      { label: 'Blazor', value: 'Blazor' },
                    ],
                    defaultValue: [],
                  }),
                  packageManager: fields.select({
                    label: 'Package manager',
                    options: [
                      { label: 'npm', value: 'npm' },
                      { label: 'yarn', value: 'yarn' },
                      { label: 'pnpm', value: 'pnpm' },
                      { label: 'NuGet', value: 'nuget' },
                    ],
                    defaultValue: 'npm',
                  }),
                  packageName: fields.text({ label: 'Package name' }),
                  installCommand: fields.text({ label: 'Install command' }),
                  changelogUrl: fields.url({ label: 'Changelog URL' }),
                  docsUrl: fields.url({ label: 'Docs URL' }),
                  newComponents: fields.array(fields.text({ label: 'Component' }), {
                    label: 'New components',
                  }),
                  newFeatures: fields.array(fields.text({ label: 'Feature' }), {
                    label: 'New features',
                  }),
                  breakingChanges: fields.checkbox({
                    label: 'Has breaking changes',
                    defaultValue: false,
                  }),
                  breakingChangeSummary: fields.text({
                    label: 'Breaking change summary',
                    multiline: true,
                  }),
                  minFrameworkVersion: fields.text({ label: 'Minimum framework version' }),
                  tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags' }),
                }),
              },
            ),
          },
          { label: 'SEO metadata' },
        ),
        content: contentField,
      },
    }),

    /**
     * Gated long-form assets. The landing copy is ordinary MDX; the asset
     * itself is a `fields.file` upload, so the PDF lands in public/uploads
     * next to the images and is served as a plain static file.
     */
    whitepapers: collection({
      label: 'Whitepapers',
      slugField: 'title',
      path: 'src/content/whitepapers/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'topic', 'publishDate'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        description: fields.text({ label: 'Description', multiline: true }),
        publishDate: fields.date({ label: 'Publish date' }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        topic: fields.select({
          label: 'Topic',
          options: [
            { label: 'Uncategorized', value: 'Uncategorized' },
            { label: 'Design Systems', value: 'Design Systems' },
            { label: 'App Development', value: 'App Development' },
            { label: 'Data Visualization', value: 'Data Visualization' },
            { label: 'Productivity', value: 'Productivity' },
          ],
          defaultValue: 'Uncategorized',
        }),
        coverImage: fields.image({
          label: 'Cover image',
          directory: 'public/uploads',
          publicPath: '/uploads/',
        }),
        // `fields.file` rather than `fields.image` — same upload mechanics, no
        // image-type restriction, so this accepts the PDF.
        asset: fields.file({
          label: 'Whitepaper file (PDF)',
          description: 'The downloadable asset itself.',
          directory: 'public/uploads/whitepapers',
          publicPath: '/uploads/whitepapers/',
        }),
        pageCount: fields.integer({ label: 'Page count' }),
        gated: fields.checkbox({
          label: 'Require a form before download',
          defaultValue: true,
        }),
        tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags' }),
        seo: fields.object(
          {
            title: fields.text({ label: 'SEO title' }),
            description: fields.text({ label: 'SEO description', multiline: true }),
            ogImage: fields.image({
              label: 'Open Graph image',
              directory: 'public/uploads',
              publicPath: '/uploads/',
            }),
            noindex: fields.checkbox({ label: 'Hide from search engines (noindex)', defaultValue: false }),
            canonicalUrl: fields.url({ label: 'Canonical URL' }),
          },
          { label: 'SEO metadata' },
        ),
        content: contentField,
      },
    }),

    /**
     * Standalone marketing pages (About, Pricing, …). No date, no author, no
     * section — a page is not an article — but the same MDX editor, so authors
     * get the identical component palette they use for posts.
     */
    pages: collection({
      label: 'Pages',
      slugField: 'title',
      path: 'src/content/pages/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title'],
      schema: {
        title: fields.slug({
          name: { label: 'Title' },
          slug: { description: 'Becomes the URL: /{slug}' },
        }),
        description: fields.text({ label: 'Description', multiline: true }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        updatedDate: fields.date({ label: 'Last updated' }),
        seo: fields.object(
          {
            title: fields.text({ label: 'SEO title' }),
            description: fields.text({ label: 'SEO description', multiline: true }),
            ogImage: fields.image({
              label: 'Open Graph image',
              directory: 'public/uploads',
              publicPath: '/uploads/',
            }),
            noindex: fields.checkbox({ label: 'Hide from search engines (noindex)', defaultValue: false }),
            canonicalUrl: fields.url({ label: 'Canonical URL' }),
          },
          { label: 'SEO metadata' },
        ),
        content: contentField,
      },
    }),
  },
});



// import { config, fields, collection } from '@keystatic/core';
// import { block, inline, repeating, wrapper } from '@keystatic/core/content-components';
// import * as preview from './src/keystatic/previews';
// // Written by the `uploadsManifest` integration in astro.config.mjs on every dev
// // start and build — Keystatic has no media library, so this is what lets an
// // author pick an image that is already in public/uploads.
// import uploads from './src/keystatic/uploads.json';

// const existingImageOptions: { label: string; value: string }[] = (uploads as string[]).length
//   ? (uploads as string[]).map((src) => ({ label: src.replace('/uploads/', ''), value: src }))
//   : [{ label: 'No images uploaded yet', value: '' }];

// /**
//  * Keystatic configuration.
//  *
//  * - storage `cloud` commits through Keystatic Cloud to the connected GitHub
//  *   repo, so editors sign in by email and never need repo access.
//  * - The `content` MDX field registers "content components" so a marketing
//  *   editor can INSERT our custom Astro / Ignite UI components from a menu,
//  *   fill in a small form, and never see raw MDX.
//  * - Every component carries a `ContentView`, so the block editor shows the
//  *   component rendered live (real `<igc-*>` custom elements) instead of a
//  *   generic placeholder. See `src/keystatic/previews.tsx`.
//  *
//  * This file is `.tsx` because those previews are JSX.
//  */
// export default config({
//   storage: {
//     kind: 'cloud',
//     // The Keystatic project lives in `keystatic-astro/`, but cloud storage
//     // resolves every `path` below against the REPO root. Without this prefix
//     // Keystatic would look for `src/content/blog/*` at the top level and find
//     // nothing. Local mode needs no prefix, which is why it worked without it.
//     pathPrefix: 'keystatic-astro',

//     // For local file-system editing instead, swap back to:
//     // kind: 'local',
//   },
//   // Keystatic Cloud team/project slug. The GitHub repo this writes to
//   // (dobromirts/test-cms) is connected on the Cloud dashboard, not here.
//   cloud: {
//     project: 'dwadawd/test-cms',
//   },
//   ui: {
//     brand: { name: 'Ignite UI — Keystatic POC' },
//   },
//   collections: {
//     blog: collection({
//       label: 'Blog',
//       slugField: 'title',
//       path: 'src/content/blog/*',
//       format: { contentField: 'content' },
//       entryLayout: 'content',
//       // Adds a "Preview" button to the entry toolbar that opens the real
//       // rendered Astro page. The in-editor ContentViews show the components
//       // live while writing; this is the final, fully-styled page.
//       previewUrl: '/blog/{slug}',
//       schema: {
//         title: fields.slug({ name: { label: 'Title' } }),
//         description: fields.text({ label: 'Description', multiline: true }),
//         publishDate: fields.date({ label: 'Publish date' }),
//         updatedDate: fields.date({ label: 'Last updated' }),
//         draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
//         author: fields.text({ label: 'Author', defaultValue: 'Infragistics' }),
//         authorUrl: fields.url({ label: 'Author profile URL' }),
//         authorAvatar: fields.image({
//           label: 'Author avatar',
//           directory: 'public/uploads',
//           publicPath: '/uploads/',
//         }),
//         heroImage: fields.image({
//           label: 'Hero image',
//           description: 'Shown in the post header band.',
//           directory: 'public/uploads',
//           publicPath: '/uploads/',
//         }),
//         section: fields.text({
//           label: 'Section',
//           description: 'Category — emitted as article:section.',
//         }),
//         tags: fields.array(fields.text({ label: 'Tag' }), {
//           label: 'Tags',
//           description: 'Emitted as article:tag and JSON-LD keywords.',
//         }),
//         relatedPosts: fields.array(
//           fields.relationship({ label: 'Post', collection: 'blog' }),
//           {
//             label: 'Related articles',
//             description:
//               'Shown as cards at the end of the post. Leave empty to fall back to posts sharing a tag.',
//           },
//         ),
//         seo: fields.object(
//           {
//             title: fields.text({ label: 'SEO title' }),
//             description: fields.text({ label: 'SEO description', multiline: true }),
//             ogImage: fields.image({
//               label: 'Open Graph image',
//               description: 'Upload an image — it is written to public/uploads.',
//               directory: 'public/uploads',
//               publicPath: '/uploads/',
//             }),
//             noindex: fields.checkbox({ label: 'Hide from search engines (noindex)', defaultValue: false }),
//             canonicalUrl: fields.url({
//               label: 'Canonical URL',
//               description: 'Set when this post duplicates content published elsewhere.',
//             }),
//             // Structured release metadata. Hidden until the author ticks the
//             // box, so ordinary posts keep a short SEO panel.
//             release: fields.conditional(
//               fields.checkbox({
//                 label: 'This is a product release post',
//                 description: 'Adds structured release metadata (JSON-LD + metadata block).',
//                 defaultValue: false,
//               }),
//               {
//                 false: fields.empty(),
//                 true: fields.object({
//                   product: fields.text({ label: 'Product', defaultValue: 'Ignite UI CLI' }),
//                   version: fields.text({ label: 'Version' }),
//                   releaseLine: fields.text({ label: 'Release line', description: 'e.g. 15.0.0-15.4.1' }),
//                   releaseDate: fields.date({ label: 'Release date' }),
//                   frameworks: fields.multiselect({
//                     label: 'Frameworks',
//                     options: [
//                       { label: 'Angular', value: 'Angular' },
//                       { label: 'React', value: 'React' },
//                       { label: 'Web Components', value: 'Web Components' },
//                       { label: 'Blazor', value: 'Blazor' },
//                     ],
//                     defaultValue: [],
//                   }),
//                   packageManager: fields.select({
//                     label: 'Package manager',
//                     options: [
//                       { label: 'npm', value: 'npm' },
//                       { label: 'yarn', value: 'yarn' },
//                       { label: 'pnpm', value: 'pnpm' },
//                       { label: 'NuGet', value: 'nuget' },
//                     ],
//                     defaultValue: 'npm',
//                   }),
//                   packageName: fields.text({ label: 'Package name' }),
//                   installCommand: fields.text({ label: 'Install command' }),
//                   changelogUrl: fields.url({ label: 'Changelog URL' }),
//                   docsUrl: fields.url({ label: 'Docs URL' }),
//                   newComponents: fields.array(fields.text({ label: 'Component' }), {
//                     label: 'New components',
//                   }),
//                   newFeatures: fields.array(fields.text({ label: 'Feature' }), {
//                     label: 'New features',
//                   }),
//                   breakingChanges: fields.checkbox({
//                     label: 'Has breaking changes',
//                     defaultValue: false,
//                   }),
//                   breakingChangeSummary: fields.text({
//                     label: 'Breaking change summary',
//                     multiline: true,
//                   }),
//                   minFrameworkVersion: fields.text({ label: 'Minimum framework version' }),
//                   tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags' }),
//                 }),
//               },
//             ),
//           },
//           { label: 'SEO metadata' },
//         ),
//         content: fields.mdx({
//           label: 'Content',
//           options: {
//             // Without this, editor-inserted images are written next to the
//             // entry and referenced relatively (`![](foo.gif)`), which Astro
//             // tries to resolve as an ESM import and the build fails. Sending
//             // them to public/ makes them plain static assets.
//             //
//             // Do NOT set `image: false` to force authors onto the Figure block:
//             // Keystatic then cannot represent `![](…)` at all, and opening +
//             // saving any older entry silently strips its images. Verified.
//             image: { directory: 'public/uploads', publicPath: '/uploads/' },
//           },
//           components: {
//             // --- Docs components from the igniteui-astro-components package ---
//             Badge: inline({
//               label: 'Badge',
//               description: 'Status pill (igc-badge) for headings and inline text.',
//               ContentView: preview.BadgePreview,
//               schema: {
//                 variant: fields.select({
//                   label: 'Variant',
//                   options: [
//                     { label: 'Preview', value: 'preview' },
//                     { label: 'New', value: 'new' },
//                     { label: 'Updated', value: 'updated' },
//                     { label: 'Premium', value: 'premium' },
//                     { label: 'Open Source', value: 'opensource' },
//                   ],
//                   defaultValue: 'new',
//                 }),
//               },
//             }),
//             DocsAside: wrapper({
//               label: 'Callout (DocsAside)',
//               description: 'Note / info / warning callout.',
//               ContentView: preview.DocsAsidePreview,
//               schema: {
//                 type: fields.select({
//                   label: 'Type',
//                   options: [
//                     { label: 'Note', value: 'note' },
//                     { label: 'Info', value: 'info' },
//                     { label: 'Warning', value: 'warning' },
//                   ],
//                   defaultValue: 'note',
//                 }),
//                 title: fields.text({ label: 'Custom title (optional)' }),
//               },
//             }),
//             PlatformBlock: wrapper({
//               label: 'Platform block',
//               description: 'Content shown only for the listed platforms.',
//               ContentView: preview.PlatformBlockPreview,
//               schema: {
//                 for: fields.text({
//                   label: 'Platforms (comma separated, e.g. "React, Angular")',
//                   defaultValue: 'React',
//                 }),
//               },
//             }),
//             ApiLink: inline({
//               label: 'API link',
//               description: 'Inline link to a symbol in the API reference.',
//               ContentView: preview.ApiLinkPreview,
//               schema: {
//                 type: fields.text({ label: 'Type / symbol', defaultValue: 'Rating' }),
//                 member: fields.text({ label: 'Member (optional)' }),
//                 label: fields.text({ label: 'Custom label (optional)' }),
//               },
//             }),
//             ApiRef: block({
//               label: 'API references list',
//               description: 'The "API References" list at the end of a topic.',
//               ContentView: preview.ApiRefPreview,
//               schema: {
//                 types: fields.array(fields.text({ label: 'Type' }), { label: 'Types' }),
//                 kind: fields.select({
//                   label: 'Kind',
//                   options: [
//                     { label: 'Class', value: 'class' },
//                     { label: 'Interface', value: 'interface' },
//                     { label: 'Enum', value: 'enum' },
//                     { label: 'Type', value: 'type' },
//                   ],
//                   defaultValue: 'class',
//                 }),
//                 pkg: fields.text({ label: 'Package key', defaultValue: 'core' }),
//               },
//             }),
//             Sample: block({
//               label: 'Live sample',
//               description: 'Embedded runnable demo with code tabs.',
//               ContentView: preview.SamplePreview,
//               schema: {
//                 src: fields.text({ label: 'Sample path', defaultValue: '/inputs/rating/basic' }),
//                 height: fields.integer({ label: 'Height (px)', defaultValue: 400 }),
//                 alt: fields.text({ label: 'Accessible title' }),
//               },
//             }),

//             // --- Ignite UI Web Components (igniteui-webcomponents) ---
//             IgcRating: block({
//               label: 'Rating (igc-rating)',
//               ContentView: preview.RatingPreview,
//               schema: {
//                 label: fields.text({ label: 'Label', defaultValue: 'Rating' }),
//                 value: fields.integer({ label: 'Value', defaultValue: 3 }),
//                 max: fields.integer({ label: 'Max', defaultValue: 5 }),
//               },
//             }),
//             ProductCard: wrapper({
//               label: 'Card (igc-card)',
//               description: 'Card with header, body and a call-to-action button.',
//               ContentView: preview.ProductCardPreview,
//               schema: {
//                 heading: fields.text({ label: 'Heading', defaultValue: 'Ignite UI' }),
//                 subtitle: fields.text({ label: 'Subtitle', defaultValue: 'Web Components' }),
//                 cta: fields.text({ label: 'Button label', defaultValue: 'Learn more' }),
//                 href: fields.text({ label: 'Button link', defaultValue: '#' }),
//               },
//             }),
//             Figure: block({
//               // Named so it clearly outranks the built-in "Image" item, which
//               // sits next to it in the block menu and has no width control.
//               label: 'Image — set width, alignment & caption',
//               description: 'Use this instead of "Image" whenever you need to resize.',
//               ContentView: preview.FigurePreview,
//               schema: {
//                 // Two ways in: upload a new file, or reuse one already in
//                 // public/uploads (Keystatic has no media library of its own).
//                 source: fields.conditional(
//                   fields.select({
//                     label: 'Image source',
//                     options: [
//                       { label: 'Choose an existing image', value: 'existing' },
//                       { label: 'Upload a new image', value: 'upload' },
//                     ],
//                     defaultValue: 'existing',
//                   }),
//                   {
//                     existing: fields.select({
//                       label: 'Existing image',
//                       options: existingImageOptions,
//                       defaultValue: existingImageOptions[0]!.value,
//                     }),
//                     upload: fields.image({
//                       label: 'Upload',
//                       directory: 'public/uploads',
//                       publicPath: '/uploads/',
//                     }),
//                   },
//                 ),
//                 alt: fields.text({
//                   label: 'Alt text',
//                   description: 'Describe the image for screen readers and search engines.',
//                 }),
//                 size: fields.select({
//                   label: 'Display width',
//                   options: [
//                     { label: 'Small (320px)', value: 'small' },
//                     { label: 'Medium (640px)', value: 'medium' },
//                     { label: 'Large (960px)', value: 'large' },
//                     { label: 'Full width', value: 'full' },
//                   ],
//                   defaultValue: 'large',
//                 }),
//                 customWidth: fields.integer({
//                   label: 'Custom width in pixels',
//                   description: 'Overrides the preset above. Leave empty to use the preset.',
//                 }),
//                 align: fields.select({
//                   label: 'Alignment',
//                   options: [
//                     { label: 'Left', value: 'left' },
//                     { label: 'Center', value: 'center' },
//                     { label: 'Right', value: 'right' },
//                   ],
//                   defaultValue: 'center',
//                 }),
//                 caption: fields.text({ label: 'Caption (optional)' }),
//               },
//             }),
//             Chip: inline({
//               label: 'Chip (igc-chip)',
//               ContentView: preview.ChipPreview,
//               schema: {
//                 label: fields.text({ label: 'Label', defaultValue: 'Beta' }),
//                 variant: fields.select({
//                   label: 'Variant',
//                   options: [
//                     { label: 'Primary', value: 'primary' },
//                     { label: 'Info', value: 'info' },
//                     { label: 'Success', value: 'success' },
//                     { label: 'Warning', value: 'warning' },
//                     { label: 'Danger', value: 'danger' },
//                   ],
//                   defaultValue: 'primary',
//                 }),
//               },
//             }),
//             AuthorCard: wrapper({
//               label: 'Author card (igc-avatar)',
//               description: 'Byline with avatar and topic chips.',
//               ContentView: preview.AuthorCardPreview,
//               schema: {
//                 name: fields.text({ label: 'Name', defaultValue: 'Jane Doe' }),
//                 role: fields.text({ label: 'Role', defaultValue: 'Developer Advocate' }),
//                 src: fields.image({
//                   label: 'Avatar image (optional)',
//                   directory: 'public/uploads',
//                   publicPath: '/uploads/',
//                 }),
//                 shape: fields.select({
//                   label: 'Avatar shape',
//                   options: [
//                     { label: 'Circle', value: 'circle' },
//                     { label: 'Rounded', value: 'rounded' },
//                     { label: 'Square', value: 'square' },
//                   ],
//                   defaultValue: 'circle',
//                 }),
//                 tags: fields.text({ label: 'Tags (comma separated)', defaultValue: 'Web Components' }),
//               },
//             }),
//             Faq: wrapper({
//               label: 'FAQ item (igc-expansion-panel)',
//               ContentView: preview.FaqPreview,
//               schema: {
//                 question: fields.text({ label: 'Question', defaultValue: 'How do I get started?' }),
//                 hint: fields.text({ label: 'Subtitle (optional)' }),
//                 open: fields.checkbox({ label: 'Expanded by default', defaultValue: false }),
//               },
//             }),
//             ProgressMeter: block({
//               label: 'Progress meter (igc-linear/circular-progress)',
//               ContentView: preview.ProgressMeterPreview,
//               schema: {
//                 label: fields.text({ label: 'Label', defaultValue: 'Coverage' }),
//                 value: fields.integer({ label: 'Value', defaultValue: 75 }),
//                 max: fields.integer({ label: 'Max', defaultValue: 100 }),
//                 type: fields.select({
//                   label: 'Shape',
//                   options: [
//                     { label: 'Linear', value: 'linear' },
//                     { label: 'Circular', value: 'circular' },
//                   ],
//                   defaultValue: 'linear',
//                 }),
//                 variant: fields.select({
//                   label: 'Variant',
//                   options: [
//                     { label: 'Primary', value: 'primary' },
//                     { label: 'Info', value: 'info' },
//                     { label: 'Success', value: 'success' },
//                     { label: 'Warning', value: 'warning' },
//                     { label: 'Danger', value: 'danger' },
//                   ],
//                   defaultValue: 'primary',
//                 }),
//                 striped: fields.checkbox({ label: 'Striped', defaultValue: false }),
//               },
//             }),
//             Divider: block({
//               label: 'Divider (igc-divider)',
//               ContentView: preview.DividerPreview,
//               schema: {
//                 type: fields.select({
//                   label: 'Type',
//                   options: [
//                     { label: 'Solid', value: 'solid' },
//                     { label: 'Dashed', value: 'dashed' },
//                   ],
//                   defaultValue: 'solid',
//                 }),
//                 middle: fields.checkbox({ label: 'Inset', defaultValue: false }),
//               },
//             }),
//             Tabs: repeating({
//               label: 'Tabs (igc-tabs)',
//               description: 'A tab set. Add one "Tab" block per panel.',
//               children: ['Tab'],
//               validation: { children: { min: 1 } },
//               ContentView: preview.TabsPreview,
//               schema: {
//                 alignment: fields.select({
//                   label: 'Alignment',
//                   options: [
//                     { label: 'Start', value: 'start' },
//                     { label: 'Center', value: 'center' },
//                     { label: 'End', value: 'end' },
//                     { label: 'Justify', value: 'justify' },
//                   ],
//                   defaultValue: 'start',
//                 }),
//               },
//             }),
//             Columns: repeating({
//               label: 'Columns',
//               description: 'Side-by-side layout. Add one "Column" per cell.',
//               children: ['Column'],
//               validation: { children: { min: 2, max: 3 } },
//               ContentView: preview.ColumnsPreview,
//               schema: {
//                 layout: fields.select({
//                   label: 'Layout',
//                   options: [
//                     { label: 'Two equal (50 / 50)', value: '50-50' },
//                     { label: 'Narrow + wide (33 / 67)', value: '33-67' },
//                     { label: 'Wide + narrow (67 / 33)', value: '67-33' },
//                     { label: 'Three equal (33 / 33 / 33)', value: '33-33-33' },
//                   ],
//                   defaultValue: '50-50',
//                 }),
//                 align: fields.select({
//                   label: 'Vertical alignment',
//                   options: [
//                     { label: 'Top', value: 'start' },
//                     { label: 'Middle', value: 'center' },
//                     { label: 'Equal height', value: 'stretch' },
//                   ],
//                   defaultValue: 'start',
//                 }),
//               },
//             }),
//             Column: wrapper({
//               label: 'Column',
//               forSpecificLocations: true,
//               ContentView: preview.ColumnPreview,
//               schema: {},
//             }),
//             Tab: wrapper({
//               label: 'Tab',
//               forSpecificLocations: true,
//               ContentView: preview.TabPreview,
//               schema: {
//                 label: fields.text({ label: 'Tab label', defaultValue: 'Overview' }),
//                 selected: fields.checkbox({ label: 'Selected by default', defaultValue: false }),
//               },
//             }),
//           },
//         }),
//       },
//     }),
//   },
// });
