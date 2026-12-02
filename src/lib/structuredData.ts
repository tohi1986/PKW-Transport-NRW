import { business } from "@/config/business";
import { contact } from "@/config/contact";
import { getSiteUrl } from "@/lib/siteUrl";

export function getBusinessStructuredData(description: string) {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    description,
    telephone: contact.phoneNumber,
    // Only the confirmed locality is included until the full business address is available.
    address: {
      "@type": "PostalAddress",
      addressLocality: business.city,
      addressRegion: business.region,
      addressCountry: business.countryCode,
    },
    areaServed: [business.city, business.region, ...business.serviceArea],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "roadside assistance",
      telephone: contact.phoneNumber,
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "00:00",
        closes: "23:59",
      },
    },
    ...(siteUrl
      ? {
          "@id": new URL("/#business", siteUrl).href,
          url: siteUrl.href,
          logo: new URL(business.logoPath, siteUrl).href,
          image: new URL(business.photoPath, siteUrl).href,
        }
      : {}),
  };
}
