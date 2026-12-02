import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

export async function getLocaleMetadata(locale: string): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({
    locale,
    namespace: "Metadata",
  });

  const siteUrl = process.env.SITE_URL?.replace(/\/+$/, "");
  const pathname = locale === routing.defaultLocale ? "/" : `/${locale}`;

  return {
    title: t("title"),
    description: t("description"),
    applicationName: "PKW Transport NRW",
    authors: [{ name: "PKW Transport NRW" }],
    creator: "PKW Transport NRW",
    publisher: "PKW Transport NRW",

    robots: {
      index: true,
      follow: true,
    },

    ...(siteUrl
      ? {
          alternates: {
            canonical: `${siteUrl}${pathname}`,
          },
        }
      : {}),
  };
}
