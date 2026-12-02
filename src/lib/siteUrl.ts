import { routing } from "@/i18n/routing";

export function getSiteUrl(): URL | undefined {
  const value = process.env.SITE_URL?.trim();
  if (!value) return undefined;

  const url = new URL(value);

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("SITE_URL must be an absolute site origin without a path.");
  }

  return url;
}

export function getLocalePath(locale: string): string {
  return locale === routing.defaultLocale ? "/" : `/${locale}`;
}

export function getLocaleUrl(siteUrl: URL, locale: string): string {
  return new URL(getLocalePath(locale), siteUrl).href;
}

export function getAlternateUrls(siteUrl: URL) {
  return {
    ...Object.fromEntries(
      routing.locales.map((locale) => [locale, getLocaleUrl(siteUrl, locale)]),
    ),
    "x-default": getLocaleUrl(siteUrl, routing.defaultLocale),
  };
}
