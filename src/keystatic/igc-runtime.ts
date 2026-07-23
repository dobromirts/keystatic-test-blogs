/**
 * Browser-only bootstrap shared by every Keystatic editor preview.
 *
 * Why the indirection: `keystatic.config.tsx` is imported BOTH by the Admin UI
 * (a `client:only` React island) and by the `/api/keystatic` server route. The
 * `igniteui-webcomponents` package touches `HTMLElement` at import time, so it
 * must never be part of the static module graph — everything below sits behind
 * a `typeof window` guard plus a dynamic import.
 *
 * Once `ensureIgniteUI()` resolves, the real `<igc-*>` custom elements are
 * defined in the Admin UI document, so previews render the actual components
 * rather than a mock-up of them.
 */
import { useEffect, useState } from 'react';
// Both stylesheets are pulled in as raw text and injected client-side, so no
// CSS ever enters the SSR module graph.
//
// This is deliberately the SAME palette the site loads in BaseLayout.astro, not
// the Admin UI's colour scheme: a preview's job is to show what gets published,
// so it must not follow Keystatic's own light/dark toggle. Change the site
// theme and change this import to match.
import themeCss from 'igniteui-webcomponents/themes/light/material.css?raw';
import previewCss from './preview.css?raw';
// The SAME layout stylesheet the page loads (BaseLayout.astro). Injecting it
// here means Columns / Grid / Bento render with identical geometry in the block
// editor and on the published page — the previews emit the real class names and
// this supplies the rules, so there is nothing left to hardcode or drift.
import layoutCss from '../styles/layout.css?raw';

const STYLE_ID = 'igc-keystatic-preview-styles';

/**
 * The `docs` icon collection used by DocsAside. The full collection lives in
 * igniteui-astro-components, but that module is not part of the package's
 * `exports` map, so the three aside icons are inlined here.
 */
const DOCS_ICONS: Record<string, string> = {
  note: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 11a1 1 0 0 0-1 1v4a1 1 0 1 0 2 0v-4a1 1 0 0 0-1-1Zm.38-3.92a1.1 1.1 0 0 0-.76 0 1 1 0 0 0-.33.21 1 1 0 0 0-.21.33 1 1 0 0 0-.08.38 1 1 0 0 0 .29.71 1 1 0 0 0 .33.21 1 1 0 0 0 1.38-.92 1 1 0 0 0-.29-.71 1 1 0 0 0-.33-.21ZM12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8Z"/></svg>`,
  info: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 24 24" fill="none"><path fill="currentColor" d="M8.625 12.375h.75V8.25h-.75v4.125Zm.7-5.325a.63.63 0 0 0 .137-.329.63.63 0 0 0-.134-.329.63.63 0 0 0-.328-.132.63.63 0 0 0-.329.132.63.63 0 0 0-.132.329.63.63 0 0 0 .136.329.63.63 0 0 0 .325.133.63.63 0 0 0 .325-.133ZM9.002 15.75a6.7 6.7 0 0 1-2.632-.531 6.8 6.8 0 0 1-2.145-1.443 6.8 6.8 0 0 1-1.443-2.142A6.7 6.7 0 0 1 2.25 9.002c0-.933.177-1.81.531-2.632A6.8 6.8 0 0 1 4.224 4.226 6.8 6.8 0 0 1 6.366 2.78 6.7 6.7 0 0 1 8.998 2.25c.933 0 1.81.177 2.632.531a6.8 6.8 0 0 1 2.145 1.443 6.8 6.8 0 0 1 1.443 2.142c.354.822.532 1.699.532 2.632a6.7 6.7 0 0 1-.531 2.628 6.8 6.8 0 0 1-1.443 2.145 6.8 6.8 0 0 1-2.142 1.443 6.7 6.7 0 0 1-2.632.536ZM9 15a5.79 5.79 0 0 0 4.256-1.744A5.79 5.79 0 0 0 15 9a5.79 5.79 0 0 0-1.744-4.256A5.79 5.79 0 0 0 9 3a5.79 5.79 0 0 0-4.256 1.744A5.79 5.79 0 0 0 3 9a5.79 5.79 0 0 0 1.744 4.256A5.79 5.79 0 0 0 9 15Z"/></svg>`,
  warning: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 24 24" fill="none"><path fill="currentColor" d="M2.048 15 9 3l6.952 12H2.048Zm1.29-.75h11.324L9 4.5 3.338 14.25Zm5.987-1.175a.63.63 0 0 0 .137-.325.63.63 0 0 0-.137-.325.63.63 0 0 0-.325-.137.63.63 0 0 0-.325.137.63.63 0 0 0-.137.325.63.63 0 0 0 .137.325.63.63 0 0 0 .325.137.63.63 0 0 0 .325-.137Zm-.7-1.537h.75v-3.75h-.75v3.75Z"/></svg>`,
};

let boot: Promise<void> | null = null;

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `${themeCss}\n${layoutCss}\n${previewCss}`;
  // Prepended so the Admin UI's own stylesheet still wins over the palette.
  document.head.prepend(style);
}

/**
 * Defines every Ignite UI element used by a preview and registers the `docs`
 * icon collection. Idempotent — the work happens once per Admin UI page load.
 */
export function ensureIgniteUI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!boot) {
    boot = (async () => {
      injectStyles();
      const igc = await import('igniteui-webcomponents');
      igc.defineComponents(
        igc.IgcAvatarComponent,
        igc.IgcBadgeComponent,
        igc.IgcButtonComponent,
        igc.IgcCardActionsComponent,
        igc.IgcCardComponent,
        igc.IgcCardContentComponent,
        igc.IgcCardHeaderComponent,
        igc.IgcChipComponent,
        igc.IgcCircularProgressComponent,
        igc.IgcDividerComponent,
        igc.IgcExpansionPanelComponent,
        igc.IgcIconComponent,
        igc.IgcLinearProgressComponent,
        igc.IgcRatingComponent,
        igc.IgcTabComponent,
        igc.IgcTabsComponent,
      );
      for (const [name, svg] of Object.entries(DOCS_ICONS)) {
        igc.registerIconFromText(name, svg, 'docs');
      }
    })();
  }
  return boot;
}

/**
 * `true` once the custom elements are upgradeable. Previews render a
 * placeholder until then so React never mounts an `<igc-*>` tag whose
 * properties do not exist yet.
 */
export function useIgniteUI(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    ensureIgniteUI().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}
