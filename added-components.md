The Keystatic POC now has 15 content components, all rendering live in the block editor.

Added from igniteui-webcomponents — new .astro wrappers in src/components/: Chip.astro (igc-chip), AuthorCard.astro (igc-avatar + igc-chip), Faq.astro (igc-expansion-panel), ProgressMeter.astro (igc-linear/circular-progress), Divider.astro, Tabs.astro/Tab.astro. ProductCard.astro was rewritten onto the real igc-card family instead of hand-rolled divs.

Added from igniteui-astro-components: ApiLink, ApiRef and Sample, alongside the existing Badge/DocsAside/PlatformBlock. middleware.ts now supplies the apiPackages + envVars those need.

Preview — the config became keystatic.config.tsx so every component can declare a ContentView, backed by a new src/keystatic/ folder. The previews mount the actual <igc-*> elements, not mock markup. The config is imported by both the admin island and the /api/keystatic server route, so igniteui-webcomponents is loaded via a dynamic import behind a typeof window guard, and both stylesheets are injected as raw text — nothing CSS or DOM-related enters the SSR graph.

Four components can't render truthfully in an editor (PlatformBlock needs the build platform, Sample the demo host, ApiRef/ApiLink the API registry), so those show a labelled frame of what will be emitted rather than pretending.

Two things I found and fixed along the way, both of which were also breaking the published site:

No Ignite UI theme stylesheet was loaded anywhere, so components rendered with unresolved custom properties — transparent chips, invisible dividers, serif text. BaseLayout now loads the dark theme, the preview injects the light one.
The slotting components' shadow templates contain whitespace around their <slot>s, which inherits the page line-height and added ~100px of empty line boxes inside cards and expansion panels.
Verified by driving a real browser: 20 previews render with 0 stuck in the loading state and no page errors, and a save through the Admin UI round-trips the MDX with only Keystatic's own formatting normalisation — the inline components, the ApiRef array field, and the repeating Tabs/Tab structure all survive intact. npm run build is clean.





Where the preview is. Keystatic has no split preview pane — the block editor is the preview. What you see at /keystatic/collection/blog/item/<slug> is the ContentView rendering the real <igc-*> elements inline as you type. For the fully-styled final page I've now added previewUrl: '/blog/{slug}' to the collection, which puts a Preview button in the entry toolbar (the external-link icon, left of Save) that opens the actual Astro page. Confirmed it renders.

Why everything lands inside the card. ProductCard is registered as a Keystatic wrapper, so its body is a genuine editable region — that's what lets you put rich content in the card. The cursor therefore stays inside, and blocks you insert become children.

To get out: press Enter to create an empty paragraph at the end of the card, then Enter again — Keystatic pops that empty paragraph out below the block. I tested it: text typed inside stayed in the card, and after Enter-Enter the next text landed as a sibling after it.

Which components behave which way:

wrapper (typable body, needs the Enter-Enter escape): DocsAside, PlatformBlock, ProductCard, AuthorCard, Faq, Tab
block (self-contained, form-only — cursor can't get in): IgcRating, ProgressMeter, Divider, ApiRef, Sample
inline (sits in a sentence): Badge, Chip, ApiLink
If the escape gesture is too fiddly for ProductCard, I can switch it to a block and move the body text into a form field — you'd lose rich formatting in the card body but it becomes impossible to type into.

One thing you should know: npm run build is currently failing, and it's from the entries you created in the CMS while I was working — rw.mdx contains ![](mobile-version.gif), but that file was never written to disk (src/content/blog/rw/content/ is empty). Astro tries to resolve the relative image as an ESM import and Rollup errors out. I left your three scratch entries (rw.mdx, rw-copy.mdx, importMd.mdx) untouched.

I did fix the underlying cause for future inserts — the content field now stores uploads in public/uploads and references them as /uploads/…, so they're plain static assets. Want me to clear that dead image reference out of rw.mdx to unblock the build, or delete the scratch entries entirely?\



The build prints output: "static", so all pages are prerendered. From the last successful run:


prerendering static routes
▶ src/pages/blog/[...slug].astro
  └─ /blog/building-docs-with-ignite-ui/index.html
▶ src/pages/blog/index.astro   └─ /blog/index.html
▶ src/pages/index.astro        └─ /index.html
Layout:

dist/client/blog/<slug>/index.html — one per post
dist/client/blog/index.html, dist/client/index.html
dist/client/_astro/ — the JS/CSS chunks, including the defineComponents(...) bundles
dist/server/ exists only because of the Node adapter, which is there purely for the CMS: /keystatic and /api/keystatic/* are injected with prerender: false so they can't be static. If you don't want the CMS in production, dist/client/ alone is deployable to any static host.

Three things worth knowing:

Drafts are skipped. Both blog/[...slug].astro:7 and blog/index.astro:5 filter on !p.data.draft, so ticking "Draft" in the CMS means no HTML is emitted for that post.

The Ignite UI components are client-side. The HTML contains <igc-card>, <igc-chip> etc. as plain custom-element tags with the content inside; they upgrade once the _astro/*.js chunks load. Content is in the HTML for SEO, but the styling needs JS.

Right now the build produces nothing at all. It still fails on the dead mobile-version.gif reference in rw.mdx, and Astro clears dist/ before building — which is why there's no dist/ folder on disk at the moment. Say the word and I'll drop that one image reference (or the scratch entries) to unblock it.





The asymmetry comes from what each package actually ships:

igniteui-astro-components ships .astro files — already Astro components. Nothing to add, so we import them directly.
igniteui-webcomponents ships custom-element classes. Astro and MDX can't render a class; they can only emit a <igc-chip> tag, which is inert until something registers the element.
So the wrapper isn't ceremony — it supplies three things the raw tag can't:

1. Registration. Each wrapper's client <script> calls defineComponents(...). Astro compiles those into per-component chunks loaded only where used — verified in the build:


rw-copy                      → AuthorCard Badge Chip Faq IgcRating Tabs
building-docs-with-ignite-ui → …the same 6 + Divider DocsAside ProductCard ProgressMeter Sample
Without wrappers you'd register everything globally in BaseLayout and ship all component JS on every page.

2. Boolean attributes — this is the sharp one. I checked Astro's renderer (render/util.js):


function handleBooleanAttribute(key, value, shouldEscape, tagName) {
  if (tagName && isCustomElement(tagName)) {
    return markHTMLString(` ${key}="${toAttributeString(value, shouldEscape)}"`);
  }
  return markHTMLString(value ? ` ${key}` : "");
}
For custom elements specifically, Astro writes the boolean out literally. So a raw <igc-expansion-panel open={false}> in MDX renders open="false" — and Lit treats attribute presence as true, so the panel would render open when the author asked for closed. Silent, and exactly the kind of thing a content editor can't debug. Every wrapper uses open={open ? '' : undefined} instead, because null/undefined is the one case Astro omits entirely. That's why Tab.astro and Faq.astro look the way they do.

3. Composition and defaults. Several aren't 1:1 at all — ProductCard.astro is five elements with slot wiring, AuthorCard.astro is avatar + chips + initials derivation, ProgressMeter.astro switches between linear and circular.

Plus the Keystatic angle: a content component serialises to its registered name, and that name has to resolve through the components map in mdx-components.ts.

Where your instinct is right: Chip, Divider and Tab are near pass-throughs — label/variant, type/middle, label/selected. Those three could go if we registered all elements globally in BaseLayout and let MDX emit raw <igc-*> tags. You'd trade away the per-page JS splitting and the boolean guard above (Tab's selected and Divider's middle are both booleans, so both would hit it). Want me to try that for those three so you can compare?