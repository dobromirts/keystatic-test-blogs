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

  // Keystatic builds the GitHub OAuth `redirect_uri` from the request origin.
  // On proxied hosts like Vercel the serverless function receives the request
  // as `https://localhost/...`, so Keystatic would send GitHub a localhost
  // callback that doesn't match the GitHub App and fails with
  // "redirect_uri is not associated with this application". The real public
  // host arrives in `x-forwarded-host`; rebuild the login request from it so
  // the redirect_uri matches the registered callback URL. Scoped to the login
  // GET route only (no body to preserve). The `forwardedHost !== url.host`
  // guard prevents an infinite rewrite loop, since re-running with the fixed
  // request makes the host already correct.
  const url = new URL(context.request.url);
  if (url.pathname === '/api/keystatic/github/login') {
    const forwardedHost = context.request.headers.get('x-forwarded-host');
    if (forwardedHost && forwardedHost !== url.host) {
      const forwardedProto =
        context.request.headers.get('x-forwarded-proto') ?? 'https';
      const publicUrl = `${forwardedProto}://${forwardedHost}${url.pathname}${url.search}`;
      return next(
        new Request(publicUrl, {
          method: context.request.method,
          headers: context.request.headers,
        })
      );
    }
  }

  return next();
});
