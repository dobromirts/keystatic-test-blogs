// Self-contained wrappers around native igniteui-webcomponents elements:
import AuthorCard from './AuthorCard.astro';
import Bento from './Bento.astro';
import BentoItem from './BentoItem.astro';
import Chip from './Chip.astro';
import Column from './Column.astro';
import Columns from './Columns.astro';
import ContentImage from './ContentImage.astro';
import Divider from './Divider.astro';
import Faq from './Faq.astro';
import Figure from './Figure.astro';
import Grid from './Grid.astro';
import GridCell from './GridCell.astro';
import IgcRating from './IgcRating.astro';
import ProductCard from './ProductCard.astro';
import ProgressMeter from './ProgressMeter.astro';
import Tab from './Tab.astro';
import Tabs from './Tabs.astro';

// Docs MDX components consumed from the published npm package
// `igniteui-astro-components` (each .astro is imported via its full subpath):
import ApiLink from 'igniteui-astro-components/components/mdx/ApiLink.astro';
import ApiRef from 'igniteui-astro-components/components/mdx/ApiRef.astro';
import Badge from 'igniteui-astro-components/components/mdx/Badge.astro';
import DocsAside from 'igniteui-astro-components/components/mdx/DocsAside.astro';
import PlatformBlock from 'igniteui-astro-components/components/mdx/PlatformBlock.astro';
import Sample from 'igniteui-astro-components/components/mdx/Sample.astro';

/**
 * Component map passed to <Content components={components} /> so CMS-authored
 * MDX can use these tags WITHOUT `import` statements in the content file.
 *
 * The keys must match the content-component names registered in
 * `keystatic.config.tsx`.
 */
export const components = {
  // igniteui-astro-components
  ApiLink,
  ApiRef,
  Badge,
  DocsAside,
  PlatformBlock,
  Sample,
  // igniteui-webcomponents wrappers
  AuthorCard,
  Bento,
  BentoItem,
  Chip,
  Column,
  Columns,
  Divider,
  Faq,
  Figure,
  Grid,
  GridCell,
  IgcRating,
  ProductCard,
  ProgressMeter,
  Tab,
  Tabs,
  // Overrides the built-in markdown element: every `![alt](src)` an author
  // inserts with Keystatic's native image button renders through this, so it
  // carries real width/height and lazy loading.
  img: ContentImage,
};
