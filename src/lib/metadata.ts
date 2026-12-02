import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { business } from "@/config/business";
import { getLocaleUrl, getSiteUrl } from "@/lib/siteUrl";

export async function getLocaleMetadata(locale: string): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Metadata" });
  const siteUrl = getSiteUrl();

  const title = t("title");
  const description = t("description");

  const metadata: Metadata = {
    title,
    description,
    applicationName: business.name,
    authors: [{ name: business.name }],
    creator: business.name,
    publisher: business.name,
    robots: {
      index: Boolean(siteUrl),
      follow: Boolean(siteUrl),
    },
  };

  // Do not publish canonical or social URLs for preview deployments.
  if (!siteUrl) return metadata;

  const canonical = getLocaleUrl(siteUrl, locale);
  const image = {
    url: new URL(business.socialImage.path, siteUrl).href,
    width: business.socialImage.width,
    height: business.socialImage.height,
    type: business.socialImage.type,
    alt: t("imageAlt"),
  };

  return {
    ...metadata,
    metadataBase: siteUrl,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: business.name,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}
