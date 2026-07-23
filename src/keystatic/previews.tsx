/**
 * Live previews (`ContentView`) for every Keystatic content component.
 *
 * These render the SAME Ignite UI custom elements the published page renders —
 * `useIgniteUI()` defines them in the Admin UI document first, so what an
 * editor sees in the block editor is the real `<igc-*>` component, not a
 * screenshot or a re-implementation.
 *
 * Components whose real output depends on build-time context the editor does
 * not have (`PlatformBlock` needs the active platform, `Sample` needs the demo
 * host, `ApiRef`/`ApiLink` need the API registry) render a labelled frame that
 * shows exactly what will be emitted instead of silently rendering nothing.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useIgniteUI } from './igc-runtime';

/** An uploaded asset as `fields.image` hands it to a ContentView. */
type ImageAsset = { data: Uint8Array; extension: string; filename: string } | null;

/**
 * `fields.image` gives the editor the raw bytes of a freshly uploaded file (it
 * only becomes a `/uploads/…` path once the entry is saved), so previews need a
 * temporary object URL to display it.
 */
function useAssetUrl(asset: ImageAsset): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!asset) {
      setUrl(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(new Blob([asset.data as BlobPart]));
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [asset]);
  return url;
}

/** Shared shell: scopes the preview CSS and waits for the elements to exist. */
function Preview({
  children,
  inline = false,
}: {
  children: ReactNode;
  inline?: boolean;
}) {
  const ready = useIgniteUI();
  const Tag = inline ? 'span' : 'div';
  if (!ready) {
    return (
      <Tag className="igc-preview igc-preview--loading">Loading Ignite UI components…</Tag>
    );
  }
  return <Tag className="igc-preview">{children}</Tag>;
}

/** Non-editable chrome inside a `wrapper` preview (labels, titles, icons). */
function Chrome({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={className} contentEditable={false} style={{ userSelect: 'none' }}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * igniteui-astro-components (docs MDX components)
 * ------------------------------------------------------------------ */

const BADGE_LABELS: Record<string, string> = {
  preview: 'Preview',
  new: 'New',
  updated: 'Updated',
  premium: 'Premium',
  opensource: 'Open Source',
};

export function BadgePreview({ value }: { value: { variant: string } }) {
  return (
    <Preview inline>
      <igc-badge class={`igd-badge ${value.variant}`}>
        <span>{BADGE_LABELS[value.variant] ?? value.variant}</span>
      </igc-badge>
    </Preview>
  );
}

const ASIDE_LABELS: Record<string, string> = {
  note: 'Note',
  info: 'Info',
  warning: 'Warning',
};

export function DocsAsidePreview({
  value,
  children,
}: {
  value: { type: string; title: string };
  children: ReactNode;
}) {
  const label = value.title || ASIDE_LABELS[value.type] || 'Note';
  return (
    <Preview>
      <div className={`igd-aside igd-aside--${value.type}`}>
        <igc-icon class="igd-aside__icon" name={value.type} collection="docs" aria-hidden="true" />
        <span className="igd-aside__title" contentEditable={false} style={{ userSelect: 'none' }}>
          {label}
        </span>
        <div className="igd-aside__content">{children}</div>
      </div>
    </Preview>
  );
}

export function PlatformBlockPreview({
  value,
  children,
}: {
  value: { for: string };
  children: ReactNode;
}) {
  return (
    <Preview>
      <div className="igc-preview__frame">
        <Chrome>
          <span className="igc-preview__tag">Only shown for: {value.for || '—'}</span>
        </Chrome>
        <div className="igd-platform-block">{children}</div>
      </div>
    </Preview>
  );
}

export function ApiLinkPreview({
  value,
}: {
  value: { type: string; member: string; label: string };
}) {
  const fallback = value.member ? `${value.type}.${value.member}` : value.type;
  return (
    <Preview inline>
      <a href="#" onClick={(e) => e.preventDefault()}>
        <code>{value.label || fallback || 'ApiLink'}</code>
      </a>
    </Preview>
  );
}

export function ApiRefPreview({
  value,
}: {
  value: { types: readonly string[]; kind: string; pkg: string };
}) {
  const types = value.types.filter(Boolean);
  return (
    <Preview>
      <div className="igc-preview__frame">
        <span className="igc-preview__tag">
          API References · {value.kind} · {value.pkg}
        </span>
        <ul className="igd-api-ref">
          {types.length === 0 ? (
            <li>
              <em>No types listed yet</em>
            </li>
          ) : (
            types.map((t) => (
              <li key={t}>
                <code>{t}</code>
              </li>
            ))
          )}
        </ul>
      </div>
    </Preview>
  );
}

export function SamplePreview({
  value,
}: {
  value: { src: string; height: number | null; alt: string };
}) {
  return (
    <Preview>
      <div className="igc-preview__frame igd-sample">
        <span className="igc-preview__tag">Live sample · {value.height ?? 400}px tall</span>
        <span className="igd-sample__src">{value.src || 'No sample path set'}</span>
        {value.alt && <span className="igd-sample__src">{value.alt}</span>}
      </div>
    </Preview>
  );
}

/* ------------------------------------------------------------------ *
 * igniteui-webcomponents (real custom elements)
 * ------------------------------------------------------------------ */

export function RatingPreview({
  value,
}: {
  value: { label: string; value: number | null; max: number | null };
}) {
  return (
    <Preview>
      <div className="igd-rating">
        <igc-rating value={value.value ?? 0} max={value.max ?? 5} label={value.label} readonly />
      </div>
    </Preview>
  );
}

export function ProductCardPreview({
  value,
  children,
}: {
  value: { heading: string; subtitle: string; cta: string; href: string };
  children: ReactNode;
}) {
  return (
    <Preview>
      <igc-card class="igd-card" elevated>
        <igc-card-header>
          <h3 slot="title" contentEditable={false} style={{ userSelect: 'none' }}>
            {value.heading}
          </h3>
          <span slot="subtitle" contentEditable={false} style={{ userSelect: 'none' }}>
            {value.subtitle}
          </span>
        </igc-card-header>
        <igc-card-content>
          <div className="igd-card__body">{children}</div>
        </igc-card-content>
        <igc-card-actions>
          <Chrome>
            <igc-button slot="start" variant="contained">
              {value.cta}
            </igc-button>
          </Chrome>
        </igc-card-actions>
      </igc-card>
    </Preview>
  );
}

const FIGURE_MAX_WIDTH: Record<string, string> = {
  small: '320px',
  medium: '640px',
  large: '960px',
  full: '100%',
};

/** `fields.conditional` — either an existing path or a freshly uploaded asset. */
type FigureSource =
  | { discriminant: 'existing'; value: string }
  | { discriminant: 'upload'; value: ImageAsset };

export function FigurePreview({
  value,
}: {
  value: {
    source: FigureSource;
    alt: string;
    size: string;
    customWidth: number | null;
    align: string;
    caption: string;
  };
}) {
  // Uploads arrive as bytes and need an object URL; existing images are a path.
  const uploaded = value.source.discriminant === 'upload' ? value.source.value : null;
  const uploadedUrl = useAssetUrl(uploaded);
  const url =
    value.source.discriminant === 'existing' ? value.source.value || undefined : uploadedUrl;
  const maxWidth = value.customWidth
    ? `${value.customWidth}px`
    : (FIGURE_MAX_WIDTH[value.size] ?? '960px');
  return (
    <Preview>
      {url ? (
        <figure className={`igd-figure igd-figure--${value.align}`} style={{ maxWidth }}>
          <img src={url} alt={value.alt} />
          {value.caption && <figcaption>{value.caption}</figcaption>}
        </figure>
      ) : (
        <div className="igc-preview__frame">
          <span className="igc-preview__tag">Figure · no image chosen yet</span>
        </div>
      )}
    </Preview>
  );
}

export function ChipPreview({ value }: { value: { label: string; variant: string } }) {
  return (
    <Preview inline>
      <igc-chip class="igd-chip" variant={value.variant}>
        {value.label || 'Chip'}
      </igc-chip>
    </Preview>
  );
}

export function AuthorCardPreview({
  value,
  children,
}: {
  value: { name: string; role: string; src: ImageAsset; shape: string; tags: string };
  children: ReactNode;
}) {
  const avatarUrl = useAssetUrl(value.src);
  const tags = value.tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const initials = value.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <Preview>
      <div className="igd-author">
        <Chrome>
          <igc-avatar
            shape={value.shape}
            src={avatarUrl}
            initials={avatarUrl ? undefined : initials}
            alt={value.name}
          />
        </Chrome>
        <div className="igd-author__body">
          <Chrome>
            <span className="igd-author__name">{value.name || 'Author name'}</span>
            {value.role && <span className="igd-author__role">{value.role}</span>}
          </Chrome>
          <div className="igd-author__bio">{children}</div>
          {tags.length > 0 && (
            <Chrome className="igd-author__tags">
              {tags.map((tag) => (
                <igc-chip key={tag} variant="info">
                  {tag}
                </igc-chip>
              ))}
            </Chrome>
          )}
        </div>
      </div>
    </Preview>
  );
}

export function FaqPreview({
  value,
  children,
}: {
  value: { question: string; hint: string };
  children: ReactNode;
}) {
  return (
    <Preview>
      {/* Always expanded in the editor — collapsed content would be uneditable. */}
      <igc-expansion-panel class="igd-faq" open>
        <span slot="title" contentEditable={false} style={{ userSelect: 'none' }}>
          {value.question || 'Question'}
        </span>
        {value.hint && (
          <span slot="subtitle" contentEditable={false} style={{ userSelect: 'none' }}>
            {value.hint}
          </span>
        )}
        <div className="igd-faq__content">{children}</div>
      </igc-expansion-panel>
    </Preview>
  );
}

export function ProgressMeterPreview({
  value,
}: {
  value: {
    label: string;
    value: number | null;
    max: number | null;
    type: string;
    variant: string;
    striped: boolean;
  };
}) {
  const shared = {
    value: value.value ?? 0,
    max: value.max ?? 100,
    variant: value.variant,
  };
  return (
    <Preview>
      <div className="igd-progress">
        {value.label && <span className="igd-progress__label">{value.label}</span>}
        {value.type === 'circular' ? (
          <igc-circular-progress {...shared} />
        ) : (
          <igc-linear-progress {...shared} striped={value.striped || undefined} />
        )}
      </div>
    </Preview>
  );
}

export function DividerPreview({ value }: { value: { type: string; middle: boolean } }) {
  return (
    <Preview>
      <igc-divider class="igd-divider" type={value.type} middle={value.middle || undefined} />
    </Preview>
  );
}

/**
 * Columns / Grid / Bento previews.
 *
 * These emit the EXACT class names their Astro components emit and carry no
 * inline geometry — the layout comes entirely from layout.css, which
 * igc-runtime.ts injects into the Admin UI. So the block editor and the
 * published page are the same CSS on the same markup: what you see is what you
 * get. Do not reintroduce inline `gridTemplateColumns`/`gap` here; that is what
 * made the editor and the page disagree.
 *
 * Keystatic wraps each child block in its own editor node, and those wrappers
 * become the grid items, so the real ratio/columns show live while editing.
 */
export function ColumnsPreview({
  value,
  children,
}: {
  // `gap` post-dates the original schema, so entries written before it existed
  // arrive without one — fall back rather than emitting `igd-gap--undefined`.
  value: { layout: string; align: string; gap?: string };
  children: ReactNode;
}) {
  return (
    <Preview>
      <div className="igc-preview__frame">
        <Chrome>
          <span className="igc-preview__tag">Columns · {value.layout.replace(/-/g, ' / ')}</span>
        </Chrome>
        <div
          className={`igd-columns igd-columns--${value.layout} igd-gap--${value.gap ?? 'md'}`}
          style={{ alignItems: value.align }}
        >
          {children}
        </div>
      </div>
    </Preview>
  );
}

export function ColumnPreview({ children }: { children: ReactNode }) {
  // No preview-only border/padding: that would add spacing the page does not
  // have. Keystatic's own editor-node outline marks the cell while editing.
  return (
    <Preview>
      <div className="igd-column">{children}</div>
    </Preview>
  );
}

export function GridPreview({
  value,
  children,
}: {
  value: { columns: string; gap?: string; variant?: string };
  children: ReactNode;
}) {
  return (
    <Preview>
      <div className="igc-preview__frame">
        <Chrome>
          <span className="igc-preview__tag">
            Grid · {value.columns} columns{value.variant === 'card' ? ' · cards' : ''}
          </span>
        </Chrome>
        <div
          className={`igd-grid igd-grid--cols-${value.columns} igd-grid--${
            value.variant ?? 'plain'
          } igd-gap--${value.gap ?? 'md'}`}
        >
          {children}
        </div>
      </div>
    </Preview>
  );
}

export function GridCellPreview({ children }: { children: ReactNode }) {
  return (
    <Preview>
      <div className="igd-grid__cell">{children}</div>
    </Preview>
  );
}

export function BentoPreview({
  value,
  children,
}: {
  value: { columns: string; gap?: string };
  children: ReactNode;
}) {
  return (
    <Preview>
      <div className="igc-preview__frame">
        <Chrome>
          <span className="igc-preview__tag">Bento · {value.columns} columns</span>
        </Chrome>
        <div className={`igd-bento igd-bento--cols-${value.columns} igd-gap--${value.gap ?? 'md'}`}>
          {children}
        </div>
      </div>
    </Preview>
  );
}

export function BentoItemPreview({
  value,
  children,
}: {
  value: { colSpan?: string; rowSpan?: string; feature?: boolean };
  children: ReactNode;
}) {
  const classes = ['igd-bento__item'];
  if (value.colSpan && value.colSpan !== '1') classes.push(`igd-bento__item--col-${value.colSpan}`);
  if (value.rowSpan === '2') classes.push('igd-bento__item--row-2');
  if (value.feature) classes.push('igd-bento__item--feature');
  return (
    <Preview>
      <div className={classes.join(' ')}>{children}</div>
    </Preview>
  );
}

/**
 * `igc-tabs` requires `igc-tab` as *direct* children, but Keystatic wraps every
 * child block in its own editor node — so the tab strip is reproduced with
 * plain markup here while each tab keeps its content editable.
 */
export function TabsPreview({
  value,
  children,
}: {
  value: { alignment: string };
  children: ReactNode;
}) {
  return (
    <Preview>
      <div className="igc-preview__frame">
        <Chrome>
          <span className="igc-preview__tag">Tabs · {value.alignment}</span>
        </Chrome>
        {children}
      </div>
    </Preview>
  );
}

export function TabPreview({
  value,
  children,
}: {
  value: { label: string; selected: boolean };
  children: ReactNode;
}) {
  return (
    <Preview>
      <div className="igc-preview__frame">
        <Chrome>
          <span className="igc-preview__tag">
            {value.label || 'Tab'}
            {value.selected ? ' · selected' : ''}
          </span>
        </Chrome>
        <div className="igd-tab__content">{children}</div>
      </div>
    </Preview>
  );
}
