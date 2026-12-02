import { getTranslations } from "next-intl/server";
import { getBusinessStructuredData } from "@/lib/structuredData";
import ServiceMap from "@/components/map/ServiceMap";
import Hero from "@/components/hero/Hero";
import Stats from "@/components/stats/Stats";
import Services from "@/components/services/Services";
import Gallery from "@/components/gallery/Gallery";
import Contact from "@/components/contact/Contact";

export default async function Home() {
  const t = await getTranslations("Metadata");
  const structuredData = getBusinessStructuredData(t("description"));

  return (
    <div className="h-full w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <section id="assistent" className="h-[60svh] w-full md:h-[55svh]">
        <ServiceMap />
      </section>
      <Hero />
      <Stats />
      <Services />
      <Gallery />
      <Contact />
    </div>
  );
}
