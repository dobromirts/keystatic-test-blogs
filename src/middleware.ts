import { defineMiddleware } from 'astro:middleware';
import type { PlatformContext } from 'igniteui-astro-components/lib/types';

/**
 * The igniteui-astro-components MDX components (PlatformBlock, ApiLink, ApiRef,
 * Sample) read `Astro.locals.platformContext` / `Astro.locals.envVars`. In the
 * full docs template these are provided by the package integration; here we set
 * a minimal context so the components work in this standalone POC. Change
 * `name`/`lower`/`prefix` to switch the active platform (drives
 * <PlatformBlock for="..."> visibility and the ApiLink/ApiRef URL prefix).
 */
const platformContext: PlatformContext = {
  name: 'WebComponents',
  lower: 'web-components',
  prefix: 'Igc',
  productName: 'Ignite UI for Web Components',
  productSpinal: 'ignite-ui-web-components',
  apiPackages: {
    core: {
      docRoot: 'https://www.infragistics.com/products/ignite-ui-web-components/web-components/apis',
      packageId: 'igniteui-webcomponents',
      preserveCase: true,
      classSuffix: 'Component',
    },
  },
  packages: { common: '', charts: '', grids: '', gauges: '', maps: '' },
  links: { github: '', forums: '', repoSamples: '' },
  sassApiUrl:
    'https://www.infragistics.com/products/ignite-ui-web-components/web-components/components/themes/sass',
};

/** Consumed by <Sample> to build the demo iframe URL. */
const envVars: Record<string, string> = {
  demosBaseUrl: 'https://www.infragistics.com/products/ignite-ui-web-components/web-components/samples',
};

export const onRequest = defineMiddleware((context, next) => {
  context.locals.platformContext = platformContext;
  context.locals.envVars = envVars;
  return next();
});
