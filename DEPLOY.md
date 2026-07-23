# Deploying this Keystatic POC

## TL;DR on hosting

| Host | Blog (public pages) | `/keystatic` admin (editing) |
| --- | --- | --- |
| **GitHub Pages** | ✅ works (static) | ❌ **does not work** — needs a server |
| **Vercel / Netlify** | ✅ | ✅ (recommended) |
| **Any Node host** (Render, Railway, Fly, a VPS) | ✅ | ✅ |

**GitHub Pages is NOT a full solution for this POC.** Keystatic's admin UI
(`/keystatic`) and its API route (`/api/keystatic`) are **server-rendered** —
this project ships the Node adapter (`@astrojs/node`) for exactly that reason.
GitHub Pages only serves static files, so the blog would render but **nobody
could open or use the CMS there.** If your testers need to try the editing
experience (the point of a CMS POC), use a host that runs a server.

## Recommended: Vercel (or Netlify) — editing works

1. Swap the Node adapter for the host adapter:
   ```bash
   npm install @astrojs/vercel      # or: @astrojs/netlify
   ```
   In `astro.config.mjs` replace
   ```js
   import node from '@astrojs/node';
   // adapter: node({ mode: 'standalone' }),
   ```
   with
   ```js
   import vercel from '@astrojs/vercel';
   adapter: vercel(),
   ```
2. Set `storage` in `keystatic.config.tsx` to **GitHub mode** (local mode has no
   auth and needs a writable disk — never expose it publicly):
   ```ts
   storage: { kind: 'github', repo: { owner: 'you', name: 'this-repo' } }
   ```
   Then run Keystatic's setup wizard at `/keystatic/setup` on the deployed URL to
   create the GitHub App, and add the env vars it gives you
   (`KEYSTATIC_GITHUB_*`, `KEYSTATIC_SECRET`, `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`)
   in the host dashboard. Editors then sign in with GitHub; saves commit to the
   repo and the site rebuilds.
   - Or use **Keystatic Cloud** (email sign-in, no GitHub account per editor) —
     set `storage: { kind: 'cloud' }` + `cloud.project`.
3. Set `SITE_URL` env var to the deployed URL (used for canonical/OG tags).
4. Push to GitHub and import the repo in Vercel/Netlify. Build command
   `npm run build`, output is handled by the adapter.

## Self-host (Node) — editing works, no platform lock-in

```bash
npm install
npm run build
SITE_URL=https://your-domain node ./dist/server/entry.mjs
```
Put it behind a reverse proxy (Caddy/nginx). Use GitHub or Cloud storage as above.

## GitHub Pages — blog only, read-only (if you still want it)

Only viable if you accept **no working CMS** on the live site (edit locally with
`npm run dev`, commit, let Pages rebuild). It also needs work: the Node adapter
and the Keystatic integration must be removed for a pure-static build, and this
project uses **root-absolute links** (`/blog/…`, `/uploads/…`) that break under a
project-site subpath (`user.github.io/repo/`). Use a **user/org site**
(`user.github.io`) or a **custom domain** so the base path stays `/`.
For a POC that others should be able to *edit*, prefer Vercel/Netlify above.

## Before deploying — checklist

- [ ] `npm install` in this folder (it is standalone; deps are all from npm).
- [ ] `npm run build` succeeds locally.
- [ ] `SITE_URL` set in the host to the real URL.
- [ ] Storage switched to `github` or `cloud` (not `local`) for public editing.
- [ ] Adapter matches the host (node / vercel / netlify).
