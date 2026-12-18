/**
 * Public address of the site, without a trailing slash: SITE_URL when set, otherwise on Vercel its production
 * domain (VERCEL_PROJECT_PRODUCTION_URL, which Vercel provides at build and run time). Undefined when neither is known.
 */
export function publicSiteUrl(): string | undefined {
  const url = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return url ? url.replace(/\/+$/, "") : undefined;
}
