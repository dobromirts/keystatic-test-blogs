// @ts-check
import { readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';

/**
 * Keystatic (OSS) has no media library — `fields.image` only uploads, it can't
 * browse what is already there. `fields.cloudImage` can, but needs Keystatic
 * Cloud. So enumerate `public/uploads` here and write a manifest the Keystatic
 * config imports, turning "choose an existing image" into a normal select.
 *
 * Runs on every dev start and build, so the list stays current.
 */
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg']);

function collectUploads(dir, base = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return collectUploads(path.join(dir, entry.name), rel);
    return IMAGE_EXT.has(path.extname(entry.name).toLowerCase()) ? [`/uploads/${rel}`] : [];
  });
}

function uploadsManifest() {
  return {
    name: 'uploads-manifest',
    hooks: {
      'astro:config:setup': () => {
        const projectRoot = process.cwd();
        const files = collectUploads(path.join(projectRoot, 'public', 'uploads')).sort();
        const out = path.join(projectRoot, 'src', 'keystatic', 'uploads.json');
        mkdirSync(path.dirname(out), { recursive: true });
        writeFileSync(out, JSON.stringify(files, null, 2));
      },
    },
  };
}

// Keystatic needs a server route for its Admin UI (/keystatic), so we add an
// SSR adapter. Blog pages remain statically pre-rendered by default. Deployed
// to Vercel, which runs the /keystatic and /api/keystatic server routes.
export default defineConfig({
  // Required for absolute canonical / og:url. Without it Astro falls back to the
  // dev origin and every page ships `http://localhost:4321/...` in production.
  // On Vercel, set SITE_URL to your deployment domain (e.g. https://<app>.vercel.app).
  site: process.env.SITE_URL ?? 'https://keystatic-test-blogs.vercel.app',
  // Behind Vercel's proxy, Astro receives the request with an internal host and,
  // for security, ignores the `x-forwarded-host` header unless the host is listed
  // here. Without this, `request.url` resolves to `https://localhost`, and
  // Keystatic builds a GitHub OAuth `redirect_uri` of
  // `https://localhost/api/keystatic/github/oauth/callback` — which the GitHub
  // App rejects ("redirect_uri is not associated with this application").
  // Trusting the deployment host makes the origin (and thus redirect_uri) correct.
  security: {
    allowedDomains: [
      { hostname: 'keystatic-test-blogs.vercel.app', protocol: 'https' },
    ],
  },
  integrations: [uploadsManifest(), mdx(), react(), keystatic()],
  adapter: vercel(),
  vite: {
    css: {
      preprocessorOptions: {
        // The igniteui-astro-components SCSS uses bare `@use 'igniteui-theming/...'`
        // specifiers; add node_modules to the Sass load path so they resolve.
        scss: { loadPaths: ['node_modules'] },
      },
    },
  },
});
