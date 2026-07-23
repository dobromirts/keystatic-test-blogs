/**
 * JSX typings for the Ignite UI custom elements used inside the Keystatic
 * editor previews. React 19 forwards unknown props to custom elements as
 * attributes/properties, so a permissive per-tag signature is enough here.
 */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type IgcElement = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  [attribute: string]: unknown;
};

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'igc-avatar': IgcElement;
      'igc-badge': IgcElement;
      'igc-button': IgcElement;
      'igc-card': IgcElement;
      'igc-card-actions': IgcElement;
      'igc-card-content': IgcElement;
      'igc-card-header': IgcElement;
      'igc-chip': IgcElement;
      'igc-circular-progress': IgcElement;
      'igc-divider': IgcElement;
      'igc-expansion-panel': IgcElement;
      'igc-icon': IgcElement;
      'igc-linear-progress': IgcElement;
      'igc-rating': IgcElement;
      'igc-tab': IgcElement;
      'igc-tabs': IgcElement;
    }
  }
}
