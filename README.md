# Keystatic + Astro POC

A **Git-based CMS** (Keystatic) managing an Astro blog whose content mixes docs
components from `igniteui-astro-components` with **Ignite UI web components**.
Editors insert components from a block menu, fill in a small form, and see the
real component render inline as they type. No raw MDX, no imports in content
files.

- Site: http://localhost:4321
- Admin UI: http://localhost:4321/keystatic

```bash
npm install
npm run dev
```

---

## 1. How it works

Four moving parts:

```
keystatic.config.tsx ──▶ Admin UI (/keystatic)        writes .mdx
   registers 15                                            │
   "content components"                                    ▼
        │                                        src/content/blog/*.mdx
        │ each declares a ContentView                       │
        ▼                                                   ▼
src/keystatic/previews.tsx              src/pages/blog/[...slug].astro
   renders real <igc-*> in the editor      <Content components={components} />
                                                            │
                                                            ▼
                                            src/components/mdx-components.ts
                                              maps tag name ──▶ .astro component
```

**Authoring.** [`keystatic.config.tsx`](./keystatic.config.tsx) declares one
collection (`blog`) whose `content` field is `fields.mdx({ components: {…} })`.
Each entry in that map is a *content component*: a named block with a typed
schema. Keystatic renders a form for the schema and serialises the result to a
JSX tag in the `.mdx` file — `<Chip label="Beta" variant="success" />`.

**Rendering.** [`[...slug].astro`](./src/pages/blog/[...slug].astro) renders the
MDX and passes a component map:

```astro
<Content components={components} />
```

That map ([`mdx-components.ts`](./src/components/mdx-components.ts)) is what
resolves `<Chip>` in the content file to a real `.astro` component. The names in
this map **must match** the keys in `keystatic.config.tsx`.

**Preview.** Each content component declares a `ContentView` — a React component
rendered inside the block editor. Ours mount the *actual* `<igc-*>` custom
elements, so the editor shows the real component rather than a mock-up. See
§4 for why this needs care.

### Reading the Admin UI sidebar

`Dashboard` and `Blog` are links; **`Collections` is not** — it's an `<h3>`
section heading grouping every collection declared in `keystatic.config.tsx`.
There is one (`blog`) today, so the group has a single entry. Add another
`collection({ … })` to the config and it appears underneath.

### The three component kinds

Keystatic's kind determines how the block behaves in the editor:

| Kind | Behaviour | Used by |
| --- | --- | --- |
| `inline` | sits inside a sentence, no body | `Badge`, `Chip`, `ApiLink` |
| `block` | self-contained, form-only — the cursor can't get inside | `IgcRating`, `ProgressMeter`, `Divider`, `ApiRef`, `Sample` |
| `wrapper` | has an editable body region | `DocsAside`, `PlatformBlock`, `ProductCard`, `AuthorCard`, `Faq`, `Tab` |
| `repeating` | a wrapper constrained to specific child components | `Tabs` (children: `Tab`) |

> **Escaping a wrapper.** Because a wrapper's body is genuinely editable, the
> cursor stays inside it and new blocks become its children. To get out: press
> **Enter** to make an empty paragraph at the end, then **Enter** again —
> Keystatic pops that paragraph out below the block.

---

## 2. Components in this demo

### From `igniteui-astro-components` — used directly

These ship as `.astro` files, so they are imported straight from the package via
their `exports` subpaths and need no wrapper:

```ts
import Badge from 'igniteui-astro-components/components/mdx/Badge.astro';
```

| Component | Kind | Notes |
| --- | --- | --- |
| `Badge` | inline | `igc-badge`, five variants |
| `DocsAside` | wrapper | note / info / warning callout |
| `PlatformBlock` | wrapper | body shown only for the listed platforms |
| `ApiLink` | inline | inline API symbol link |
| `ApiRef` | block | the "API References" list |
| `Sample` | block | embedded live demo iframe |

The package exports these under `./components/mdx/*.astro`; the full map is in
its `package.json` `exports` field. `ApiLink`, `ApiRef`, `PlatformBlock` and
`Sample` read `Astro.locals.platformContext` / `Astro.locals.envVars`, which
[`src/middleware.ts`](./src/middleware.ts) supplies (see §7).

### From `igniteui-webcomponents` — wrapped

| Component | Element(s) | Kind |
| --- | --- | --- |
| `IgcRating` | `igc-rating` | block |
| `ProductCard` | `igc-card` + header/content/actions + `igc-button` | wrapper |
| `Chip` | `igc-chip` | inline |
| `AuthorCard` | `igc-avatar` + `igc-chip` | wrapper |
| `Faq` | `igc-expansion-panel` | wrapper |
| `ProgressMeter` | `igc-linear-progress` / `igc-circular-progress` | block |
| `Divider` | `igc-divider` | block |
| `Tabs` / `Tab` | `igc-tabs` / `igc-tab` | repeating + wrapper |

---

## 3. Why the web components need a wrapper

The asymmetry is not arbitrary — the two packages ship different things.
`igniteui-astro-components` ships **`.astro` files** (already Astro components,
nothing to add). `igniteui-webcomponents` ships **custom-element classes**, which
Astro and MDX cannot render on their own. The wrapper supplies three things:

**1. Registration.** Each wrapper contains a client `<script>` calling
`defineComponents(...)`. Without it the tag is emitted but never upgrades — it
renders as inert, unstyled markup. Astro compiles these into one chunk per
component, loaded only on pages that use it:

```
dist/client/blog/rw-copy/…                    → AuthorCard Badge Chip Faq IgcRating Tabs
dist/client/blog/building-docs-with-ignite-ui → …+ Divider DocsAside ProductCard ProgressMeter Sample
```

Registering everything globally in `BaseLayout` instead would ship every
component's JS on every page.

**2. Boolean attributes.** This one is a genuine footgun. Astro's attribute
renderer has a special case for custom elements:

```js
// astro/dist/runtime/server/render/util.js
function handleBooleanAttribute(key, value, shouldEscape, tagName) {
  if (tagName && isCustomElement(tagName)) {
    return markHTMLString(` ${key}="${toAttributeString(value, shouldEscape)}"`);
  }
  return markHTMLString(value ? ` ${key}` : "");
}
```

For custom elements the boolean is written out **literally**, so a raw
`<igc-expansion-panel open={false}>` renders `open="false"` — and Lit treats
attribute *presence* as true, so the panel would be **open** when the author
asked for closed. Every wrapper uses `open={open ? '' : undefined}` instead,
because `null`/`undefined` is the one case Astro omits entirely.

**3. Composition and defaults.** Several are not 1:1 wrappers at all —
`ProductCard` is five elements with slot wiring, `AuthorCard` derives initials
and lays out avatar + chips, `ProgressMeter` switches between linear and
circular.

> `Chip`, `Divider` and `Tab` *are* near pass-throughs. They could be dropped in
> favour of raw `<igc-*>` tags in MDX if all elements were registered globally —
> at the cost of the per-page JS splitting and the boolean guard above (both
> `Tab.selected` and `Divider.middle` are booleans, so both would hit it).

---

## 4. Editor previews

Everything the Admin UI needs lives in [`src/keystatic/`](./src/keystatic/).

**The SSR constraint.** `keystatic.config.tsx` is imported by *both* the Admin UI
(a `client:only` React island) and the `/api/keystatic` server route. But
`igniteui-webcomponents` touches `HTMLElement` at import time, so it must never
enter the static module graph. [`igc-runtime.ts`](./src/keystatic/igc-runtime.ts)
therefore loads it through a dynamic `import()` behind a `typeof window` guard,
and injects CSS as raw text (`?raw`) rather than as a CSS import. Previews wait
on `useIgniteUI()` before rendering, so React never mounts an `<igc-*>` tag whose
properties don't exist yet.

**Honest fallbacks.** Four components can't render truthfully in an editor —
`PlatformBlock` needs the build platform, `Sample` needs the demo host,
`ApiRef`/`ApiLink` need the API registry. Rather than pretending, those render a
labelled frame showing exactly what will be emitted.

**Two layout gotchas already handled**, worth knowing if you add components:

- The shadow templates of the slotting components (`igc-card-*`,
  `igc-expansion-panel`) contain whitespace text nodes around their `<slot>`s.
  Those inherit the page `line-height` and add ~100px of empty line boxes. Both
  stylesheets collapse `line-height` on the hosts and restore it on the slotted
  wrapper.
- `igc-chip` is a block-level flex host, so it needs
  `display: inline-flex` to sit in a sentence.

---

## 5. Styles

Three layers, in this order:

| Layer | Loaded by | Purpose |
| --- | --- | --- |
| Ignite UI palette | `BaseLayout.astro` (site) / `igc-runtime.ts` (editor) | `--ig-*` tokens. **Without it components render with unresolved custom properties** — transparent chips, invisible dividers, serif text |
| Docs tokens | `igniteui-astro-components/styles/theme.scss` | the `--igd-*` tokens `Badge` / `DocsAside` consume |
| Site / preview CSS | `global.css` (site) / `preview.css` (editor) | page palette and component layout |

### Keeping the editor and the page identical

The preview deliberately uses **the site's theme**, not Keystatic's own
light/dark toggle — a preview should show what gets *published*, not what the
Admin UI chrome is set to. Two pairs must stay in sync:

1. the theme import in `BaseLayout.astro` ↔ `igc-runtime.ts`
2. the `--igd-aside-*` tokens in `global.css` ↔ `preview.css`

Both are commented as such. Verified identical across the two contexts:
`--ig-surface-500: white`, matching `--ig-gray-900`, chip base `rgb(0,153,255)`.

`preview.css` is scoped entirely under `.igc-preview` so it can't leak into the
Admin UI chrome. That is also why the docs `theme.scss` is *not* injected into
the editor — it styles `blockquote`, tables and headings globally and would
bleed into Keystatic's own UI.

> **Note on `--ig-font-family`:** `theme.scss` asks for `aktiv-grotesk`, which
> this POC doesn't ship, so `global.css` points it at the system font stack.
> Otherwise components fall back to the browser's serif default.

---

## 6. How it builds

`npm run build` prints `output: "static"` — every page is prerendered:

```
dist/client/index.html
dist/client/blog/index.html
dist/client/blog/<slug>/index.html     one per non-draft post
dist/client/_astro/                    JS + CSS chunks
dist/server/                           /keystatic + /api/keystatic only
```

`dist/server/` exists **only** because of the Node adapter, which is there purely
for the CMS: `/keystatic` and `/api/keystatic/*` are injected with
`prerender: false`, so they can't be static. If you don't want the CMS in
production, `dist/client/` alone deploys to any static host.

Three things that surprise people:

- **Drafts are skipped.** Both blog pages filter on `!p.data.draft`, so ticking
  "Draft" emits no HTML.
- **Components are client-side.** The HTML contains `<igc-card>` etc. with their
  content inline (good for SEO), but they only *look* right once the
  `_astro/*.js` chunks load and register them.
- **`dist/client` must be served over HTTP.** Astro emits root-absolute asset
  URLs (`/_astro/…`). Opening an `index.html` directly from disk resolves those
  against the drive root (`file:///C:/_astro/…`), everything 404s, and the page
  appears completely unstyled. This is not a build problem:

  | Opened via | body background | components upgraded |
  | --- | --- | --- |
  | HTTP | `rgb(246, 247, 249)` | 5 / 5 |
  | `file://` | transparent | 0 / 5 |

---

## 7. Adding a component

Say you want `Callout` backed by `igc-banner`.

**1. Wrapper** — `src/components/Callout.astro`. `igc-banner` takes a single
`open` attribute plus `default` / `prefix` / `actions` slots:

```astro
---
interface Props { open?: boolean }
const { open = true } = Astro.props;
---
<igc-banner class="igd-callout" open={open ? '' : undefined}>
  <slot />
</igc-banner>

<script>
  import { defineComponents, IgcBannerComponent } from 'igniteui-webcomponents';
  defineComponents(IgcBannerComponent);
</script>
```

Note `open ? '' : undefined` rather than `open={open}` — see §3. This is exactly
the attribute that would misbehave: `open={false}` renders as `open="false"`,
and the banner would show when the author asked to hide it.

**2. Register the element for previews** — add `igc.IgcBannerComponent` to the
`defineComponents(...)` call in `igc-runtime.ts`, and the tag to
`igc-jsx.d.ts`.

**3. Preview** — add a `ContentView` to `src/keystatic/previews.tsx`:

```tsx
export function CalloutPreview({ children }: { children: ReactNode }) {
  return (
    <Preview>
      {/* Forced open — a closed banner would hide the editable body. */}
      <igc-banner class="igd-callout" open>{children}</igc-banner>
    </Preview>
  );
}
```

Wrap non-editable chrome (labels, titles) in `<Chrome>` so the editor doesn't
treat it as content.

**4. Content component** — in `keystatic.config.tsx`:

```ts
Callout: wrapper({
  label: 'Callout',
  ContentView: preview.CalloutPreview,
  schema: {
    open: fields.checkbox({ label: 'Visible', defaultValue: true }),
  },
}),
```

**5. Component map** — add `Callout` to `mdx-components.ts`. **The key must match
the config key**, or the tag renders as an unknown element.

**6. Styles** — add `.igd-callout` rules to *both* `global.css` and
`preview.css`.

Then check the round-trip: open an entry, insert the block, save, and confirm the
`.mdx` is what you expect. Keystatic normalises formatting on save (long
paragraphs unwrap, `x={true}` becomes `x`), which is expected.

---

## 8. Compared to the other POCs

| | **Keystatic** | **Decap** | **Sveltia** |
| --- | --- | --- | --- |
| Custom component authoring | **Typed content components** — schema + form + live preview | `registerEditorComponent` per component, manual | Decap-compatible, evolving |
| Component preview in editor | **Real `<igc-*>` rendered inline** | Preview pane, hand-written | Limited |
| Config | TypeScript (type-checked, refactorable) | YAML | YAML |
| In-CMS publish/approve | ✖ — automate with an Action | ✅ `editorial_workflow` built in | ⚠️ upcoming |
| PR per entry | ✅ GitHub mode | ✅ | ⚠️ upcoming (direct commits today) |
| Hosting | **Needs a Node server** for `/keystatic` | Static SPA | Static SPA |
| Local dev | Just `npm run dev` | Needs a Git proxy | Needs a proxy (or FS Access API) |

### Keystatic vs Decap in depth

**Recommendation: Keystatic**, for this project. The difference is not polish —
it is *how each one gets a component from the editor into the file and back*.

Decap round-trips every component through a **hand-written regular expression**
(`decap-astro/public/admin/index.html`):

```js
pattern: /^<ProductCard heading="(.*?)" subtitle="(.*?)" cta="(.*?)" href="(.*?)">\n([\s\S]*?)\n<\/ProductCard>$/,
```

Attributes must appear in that exact order with that exact whitespace. Reorder
one, add a prop, or nest a component and the match fails — the block silently
degrades to raw text in the editor. Keystatic parses and serialises the real MDX
AST. Verified by a full round-trip through the Admin UI: inline components, an
array field (`types={["Rating"]}`) and the nested `Tabs`/`Tab` structure all
survived, with only Keystatic's own formatting normalisation applied.

Three consequences, all visible in the two POCs as built:

| | Decap | Keystatic |
| --- | --- | --- |
| Component bodies | `{ name: 'text', widget: 'text' }` — a plain textarea. A callout body **cannot** contain bold, links or nested blocks | `wrapper` gives a genuinely editable rich body |
| Preview | `igcBuilders` re-implements each component in imperative DOM — a *second* implementation that drifts from the site | `ContentView` mounts the real `<igc-*>` element |
| Nesting | Effectively impossible via regex | `repeating` — `Tabs` containing `Tab`s |

Decap's preview also needs ~370 lines of glue: two `MutationObserver`s plus
`setInterval(…, 400)` and `setInterval(…, 500)` polling loops, because its
sanitizer strips unknown custom elements — components are emitted as marker
`<div>`s and hydrated afterwards. Star colours are hardcoded
(`--symbol-full-color: #fdca02`) because the theme palette never resolves there.

**Where Decap genuinely wins**, and it isn't trivial:

- **`publish_mode: editorial_workflow`** — draft → in review → ready, with a
  **Publish** button that merges the PR from inside the CMS. Keystatic opens the
  PR; approving and merging happen on GitHub, or you automate it (§9). If
  "editors must never see GitHub" is a hard requirement, this is Decap's
  strongest card.
- **Static SPA** — no Node server to run.

> Pick Keystatic unless the in-CMS publish button outranks component authoring
> quality. Those are the two things actually being traded.

### Coming from Gutenberg / WordPress

Keystatic's editor is the closest of the three to Gutenberg — insert a block from
a "+" menu, fill a form, see it render inline. Decap's markdown-plus-widgets will
feel like a downgrade to a Gutenberg author; Keystatic will feel adjacent.

Be honest with authors about what they lose:

| | Gutenberg / WordPress | Keystatic |
| --- | --- | --- |
| Publish latency | Instant | Commit → CI build → deploy (minutes) |
| Revisions | Per-save history in the UI, restore any revision | Git history — powerful, but read on GitHub |
| Scheduling | Built in | Needs a scheduled Action |
| Roles | Editor / Author / Contributor, granular | Repo permissions |
| Media | Full library — search, crop, alt text, reuse | Upload to `public/uploads`, no browser |
| Plugins | Yoast, forms, analytics, thousands more | Write it yourself |
| Autosave | Yes | Save is explicit |

**The build-and-deploy delay is the day-one shock.** Someone used to clicking
Publish and refreshing will find "wait two minutes for CI" jarring. Set that
expectation before the migration, not after.

What they gain: content lives in Git (diffable, reviewable, revertable,
branchable), there is no database or WordPress to patch, output is static — and
most relevant here, **components are owned by developers**. An editor cannot
break the design system, because the only props they can set are the ones in the
schema.

One asymmetry worth naming: doing this *in* Gutenberg would mean writing a custom
Gutenberg block (React + WP build tooling) per Ignite UI component, and content
would be locked into WordPress's serialized HTML-comment format. The Keystatic
equivalent is an `.astro` wrapper plus a schema — less work, and the output is
portable MDX.

> **Verify before committing:** the Gutenberg column is general knowledge, not a
> measurement of your WordPress setup — sanity-check it against how your authors
> actually work. In particular, confirm whether Keystatic's block editor supports
> drag-to-reorder, which Gutenberg users lean on heavily.

### If a Gutenberg-like experience is the hard requirement

Of the three POCs here, Keystatic is the closest — but none of them is a
Gutenberg clone. If "authors must barely notice the change" outranks everything
else, the honest answer is that you're shopping outside this repo:

| Option | Trade |
| --- | --- |
| **Headless WordPress** — keep Gutenberg, render with Astro via WPGraphQL | Zero retraining, keeps scheduling/roles/media/revisions. But you keep the database, the hosting and the patching, and content stays in WP's serialized-comment format |
| **TinaCMS** — Git-based, MDX-backed, edits on the live page | Closest *visual* editing while staying Git-based; same repo/PR model as here. Smaller ecosystem |
| **Storyblok** — commercial, best-in-class visual block editor | The nearest thing to Gutenberg's feel with a modern API. Paid, hosted, content lives in their service |
| **Payload** — self-hosted, block-based editor, very Gutenberg-like structure | Full control and a real block model, but you run a database |

The decision is really one question: **is content-in-Git worth retraining
authors?** If yes, Keystatic is the strongest of the three tested here. If no,
headless WordPress keeps the editor your team already knows and Astro still
renders the site.

> None of these four were built or tested in this repo — unlike the Keystatic /
> Decap / Sveltia comparisons above, which come from working code. Treat them as
> starting points for a spike, not measured results.

---

## 9. Production: the PR workflow

Local dev uses `storage: { kind: 'local' }`, which writes straight to disk. For a
team, switch to GitHub mode:

```ts
// keystatic.config.tsx
storage: {
  kind: 'github',
  repo: { owner: 'your-org', name: 'your-repo' },
  branchPrefix: 'cms/',        // optional: namespace CMS branches
},
```

### Do not commit `dist/`

`dist/` is gitignored, and it should stay that way. Committing the build output
does not get you a working CMS:

- **A repo full of files is not a running server.** `/keystatic` and
  `/api/keystatic/*` are `prerender: false` routes — they need a Node process
  executing `dist/server/entry.mjs`. Pushing `dist/` to GitHub Pages or any
  static host gives you the site *without* the Admin UI.
- Hashed asset filenames change on every build, so committed output produces
  constant merge conflicts.
- It goes stale against source the moment someone forgets to rebuild.

CI builds and deploys; **the repo holds source only**. The one thing the repo
does hold is content — the `.mdx` files the CMS writes.

### The full loop

```
                    ┌──────────────── GitHub repo (source + content) ───────────────┐
                    │                                                               │
  editor ──▶ cms.example.com/keystatic ──▶ branch cms/<slug> ──▶ Pull Request       │
             (Node: dist/server)                                       │            │
                    ▲                                                  ▼            │
                    │                                          reviewer merges      │
                    │                                                  │            │
                    └──────────────────────────────────────────────────┘            │
                                                                       │            │
                              GitHub Actions ◀── push to main ─────────┘            │
                                    │                                               │
                     build ─────────┼─────────▶ dist/client → CDN (www.example.com) │
                                    └─────────▶ dist/server → Node   (cms.example…) ┘
```

Two independent cycles: **editors** push content through the CMS into PRs;
**merges** trigger a rebuild and redeploy. The CMS never writes to the server's
disk — in GitHub mode it talks to the GitHub API, so the container is stateless.

### One-time setup

**1. GitHub App** — Settings → Developer settings → GitHub Apps:

| Setting | Value |
| --- | --- |
| Callback URL | `https://cms.example.com/api/keystatic/github/oauth/callback` |
| Permissions | `Contents: Read & write`, `Pull requests: Read & write`, `Metadata: Read` |
| Install on | the content repo |

Note the **Client ID**, generate a **Client secret**, and note the **app slug**
(the last path segment of the app's public URL).

**2. Point Keystatic at the repo** — the `storage` block above.

**3. Set the four environment variables** (next section) on the Node host, from
your secret store — never in the image.

**4. Deploy.** See §10 for on-prem and AWS shapes. Minimum viable: one Node
process serving both the site and `/keystatic`.

### What an editor experiences

1. Opens `https://cms.example.com/keystatic`. With no session, Keystatic shows
   **Sign in with GitHub**.
2. GitHub OAuth consent → redirect to
   `/api/keystatic/github/oauth/callback`. Keystatic exchanges the code for a
   **user** token and stores it in a cookie signed with `KEYSTATIC_SECRET`.
3. Every read and write from here uses *that editor's* token — commits are
   authored by them and their repo permissions apply. **No shared credentials,
   and no CMS user database to run.**
4. They create or edit a post; Keystatic opens a **branch** (`cms/<slug>`).
5. Save → commit on that branch, through the GitHub API.
6. **Create Pull Request** in the Admin UI.
7. Review and merge on GitHub → push to `main` → Actions rebuild and redeploy.

> **Editors need GitHub accounts with write access to the repo.** This is the
> usual blocker for a marketing team, and it is worth confirming before
> committing to Keystatic — there is no built-in "CMS-only user".

> **What the Preview button shows.** `previewUrl: '/blog/{slug}'` points at the
> deployed site, so it shows the *last deployed* version — not the unmerged
> branch. Keystatic also substitutes `{branch}`, so if your host builds per-PR
> deploy previews you can get true branch previews:
> `previewUrl: 'https://deploy-preview-{branch}.example.com/blog/{slug}'`.

### Environment variables

Read by the API route (`@keystatic/astro/dist/keystatic-astro-api.js`):

| Variable | Purpose |
| --- | --- |
| `KEYSTATIC_GITHUB_CLIENT_ID` | GitHub App client ID |
| `KEYSTATIC_GITHUB_CLIENT_SECRET` | GitHub App client secret |
| `KEYSTATIC_SECRET` | random string, signs the session cookie |
| `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` | the app's URL slug (used by the UI) |

Hosting shapes are in §10. In short: one build produces `dist/client` (static
site) and `dist/server` (Admin UI + API, needs Node). Run one process for both,
or split the static output to a CDN and keep the CMS on a subdomain. **Put the
CMS behind something** — GitHub sign-in gates writes, but there's no reason to
expose the admin route publicly.

> Keystatic Cloud is the managed alternative if you'd rather not run a Node
> process — it handles the GitHub App and auth for you.

### The deploy workflow

```yaml
# .github/workflows/deploy.yml
name: Build and deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run build
        env:
          SITE_URL: https://www.example.com
      # dist/client → CDN
      - run: aws s3 sync dist/client s3://$BUCKET --delete
      # dist/server → container host (App Runner / ECS / your box)
      - run: docker build -t $IMAGE . && docker push $IMAGE
```

`dist/` never enters git — it's produced here and shipped straight to the hosts.

### Auto-merge to staging

Since Keystatic has no in-CMS approve button, this Action gives editors a
one-click-equivalent: PRs from CMS branches land on `staging` automatically,
which deploys a preview site; promoting `staging` → `main` stays a human
decision.

```yaml
# .github/workflows/cms-staging.yml
name: Auto-merge CMS PRs to staging
on:
  pull_request:
    types: [opened, synchronize]
jobs:
  merge:
    if: startsWith(github.head_ref, 'cms/')
    runs-on: ubuntu-latest
    permissions: { contents: write, pull-requests: write }
    steps:
      - uses: actions/checkout@v4
      - run: gh pr merge --auto --squash "$PR"
        env:
          PR: ${{ github.event.pull_request.number }}
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

### Images

The `content` field stores editor-inserted images in `public/uploads` and
references them as `/uploads/…`:

```ts
options: { image: { directory: 'public/uploads', publicPath: '/uploads/' } }
```

Without this Keystatic writes them next to the entry and references them
relatively (`![](foo.gif)`), which Astro tries to resolve as an ESM import — and
the build fails if the file is missing.

**Nobody has to copy files into `public/` by hand.** Three places accept uploads:

| Where | Field | Result |
| --- | --- | --- |
| Body, image toolbar button | `options.image` on `fields.mdx` | `/uploads/<file>` |
| SEO → Open Graph image | `fields.image` | `/uploads/<slug>/seo/ogImage.<ext>` |
| Author card → Avatar | `fields.image` in a content component | `/uploads/…` in the MDX tag |

Verified end to end: clicking **Choose file**, picking a GIF and saving wrote
`public/uploads/building-docs-with-ignite-ui/seo/ogImage.gif` and set
`ogImage: /uploads/building-docs-with-ignite-ui/seo/ogImage.gif` in the
frontmatter. Keystatic namespaces frontmatter uploads by slug and field path and
renames the file after the field — only the extension is kept.

> **Previews and `fields.image`.** In a *content component*, `fields.image` hands
> the `ContentView` the raw bytes (`{ data, extension, filename }`), not a path —
> the path only exists after save. `useAssetUrl()` in `previews.tsx` wraps them in
> an object URL so the avatar shows immediately. Reuse it for any image prop.

### SEO and structured data

The SEO panel writes `title`, `description`, `ogImage`, `noindex`,
`canonicalUrl` and an optional structured **release metadata** block.
`BaseLayout.astro` renders the `<title>`, description, canonical link, robots
directive, Open Graph and Twitter tags.

Release metadata is a `fields.conditional` keyed on a checkbox, so ordinary posts
keep a short panel and release posts reveal ~14 extra fields (version, release
line, date, frameworks, package manager, install command, changelog/docs URLs,
new components, new features, breaking changes, min framework version, tags).
It serialises as `{ discriminant, value }`:

```yaml
seo:
  release:
    discriminant: true
    value:
      product: Ignite UI CLI
      version: 15.4.1
```

It is emitted **twice**, deliberately:

| Output | Consumer |
| --- | --- |
| `<script type="application/ld+json">` — schema.org `SoftwareApplication` | Search engines. **This is the part that does SEO work** |
| `<!-- STRUCTURED_RELEASE_METADATA … -->` | Internal tooling that greps for the block |

> **HTML comments do nothing for SEO.** Crawlers ignore them entirely, so the
> comment block is not a ranking or rich-result mechanism — JSON-LD is. The
> comment is kept only because tooling expects that exact format. If the goal is
> AI/LLM ingestion rather than search, a visible section or an `llms.txt` is a
> stronger vehicle than a comment.

Both are built by `src/lib/release-metadata.ts`, which escapes `-->` out of the
comment body and `<` inside the JSON so neither block can break out of its tag.
`fields.date` values arrive as JS `Date` (YAML parses bare `YYYY-MM-DD`), so the
helper normalises them.

See `src/content/blog/igniteui-cli-15-4-1.mdx` for a worked example.

---

## 10. Hosting it

One build produces two deployables:

```
dist/client/   static site      → any static host / CDN
dist/server/   Admin UI + API   → a Node 22+ process
```

`@astrojs/node` in `standalone` mode reads **`HOST`** and **`PORT`**:

```bash
npm ci && npm run build
HOST=0.0.0.0 PORT=3000 node ./dist/server/entry.mjs
```

That one process serves both the site and `/keystatic`, which is the simplest
thing that works. Splitting static to a CDN is an optimisation, not a
requirement.

### Which shape to choose

| Shape | When |
| --- | --- |
| **Single Node process** (site + CMS) | Default. Fewest moving parts |
| **Split**: `dist/client` → CDN, `dist/server` → small Node box for `/keystatic` only | Public site needs CDN scale; CMS is internal |
| **Static only** | You don't want the CMS in production at all — editors run it locally. Deploy `dist/client`, drop `dist/server` |

> Remember §6: `dist/client` must be **served over HTTP**. Asset URLs are
> root-absolute, so opening files from disk gives an unstyled page.

### On-prem

```
nginx (TLS, :443)
 ├── /            → proxy_pass 127.0.0.1:3000   (or serve dist/client directly)
 └── /keystatic   → proxy_pass 127.0.0.1:3000
```

Run the Node process under **systemd** (or Docker). A minimal unit:

```ini
[Service]
WorkingDirectory=/srv/keystatic-astro
ExecStart=/usr/bin/node ./dist/server/entry.mjs
Environment=HOST=127.0.0.1 PORT=3000
EnvironmentFile=/etc/keystatic.env      # the four secrets from §9
Restart=always
User=www-data
```

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node", "./dist/server/entry.mjs"]
```

Requirements: outbound HTTPS to `github.com` (the CMS talks to the GitHub API),
and a public callback URL for OAuth — GitHub must reach
`https://<host>/api/keystatic/github/oauth/callback`. **A fully air-gapped box
cannot run GitHub mode.** If the server can't be reached from the internet, keep
`storage: local` and let the CI pipeline commit, or run the CMS only on the
internal network with a GitHub App restricted accordingly.

### AWS

**Recommended: App Runner.** It takes a container or a repo, gives you HTTPS and
a stable URL, scales to zero-ish, and needs no VPC/ALB wiring — the closest fit
for one small always-on Node process.

```
GitHub ──push──▶ CodeBuild / GH Actions ──image──▶ ECR ──▶ App Runner ──▶ HTTPS
                                                             │
                                          Secrets Manager ───┘ (4 env vars)
```

Alternatives, in order of how much you'll have to operate:

| Option | Notes |
| --- | --- |
| **Amplify Hosting** | Supports Astro SSR; closest to "connect the repo and forget". Least control |
| **App Runner** | *Recommended.* Container in, HTTPS out |
| **ECS Fargate + ALB** | Choose when you already run ECS. More knobs, more YAML |
| **EC2** | Only if you want the on-prem setup above, in a VM |
| **Lambda** | Possible via a community adapter, but the Admin UI is a long-lived interactive app — a container suits it better |

**Split variant on AWS** — worth it when the public site is high-traffic:

```
S3 (dist/client) ──▶ CloudFront ──▶ www.example.com
App Runner (dist/server) ─────────▶ cms.example.com   ← Admin UI + /api/keystatic
```

Point `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` and the GitHub App callback at the CMS
hostname, and set `previewUrl` to the public site.

Whatever you pick:

- Put the **four secrets** from §9 in Secrets Manager / SSM (or systemd's
  `EnvironmentFile`), never in the image.
- **Deploys are triggered by merges**, not by the CMS. Editors commit via
  Keystatic → PR merges → CI rebuilds → the new `dist/` ships.
- Keystatic writes to **GitHub, not to the server's disk**, in GitHub mode — so
  the container stays stateless and needs no volume. (`storage: local` writes to
  disk and is for local dev only.)
- **Put the CMS behind something** — VPN, IP allow-list or your SSO. GitHub
  sign-in gates writes, but there's no reason to expose the admin route.

---

## 11. Troubleshooting

**`UnknownFilesystemError` / `ENOENT: rename …content-modules.mjs.tmp`** — two
`astro dev` servers are running against the same project. Both watch
`src/content/` and race on `.astro/`. Kill all but one.

**Build fails with `Rollup failed to resolve import "foo.gif"`** — an entry
references an image that isn't on disk. Fix or remove the reference; see §9.

**A page has no styles at all** — you opened `dist/client/**/index.html` from
disk. Serve it over HTTP; see §6.

**A component renders as an inert unstyled tag** — its element was never
registered. Check the wrapper's `<script>` and, for previews, the
`defineComponents(...)` list in `igc-runtime.ts`.
