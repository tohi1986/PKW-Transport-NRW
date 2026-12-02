
import ServiceMap from "@/components/map/ServiceMap";
import Hero from "@/components/hero/Hero";
import Stats from "@/components/stats/Stats";
import Services from "@/components/services/Services";
import Gallery from "@/components/gallery/Gallery";
import Contact from "@/components/contact/Contact";

export default function Home() {
  return (
    <div className="h-full w-full">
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
