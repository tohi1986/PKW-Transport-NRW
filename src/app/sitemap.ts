import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getAlternateUrls, getLocaleUrl, getSiteUrl } from "@/lib/siteUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  if (!siteUrl) return [];

  const languages = getAlternateUrls(siteUrl);

  return routing.locales.map((locale) => ({
    url: getLocaleUrl(siteUrl, locale),
    alternates: { languages },
  }));
}
