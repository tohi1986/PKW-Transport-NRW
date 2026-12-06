import Image from "next/image";
import { useTranslations } from "next-intl";
import { MessageCircle, MessageSquare, Phone } from "lucide-react";
import { contact } from "@/config/contact";
import ContactOptions from "./ContactOptions";

export default function Contact() {
  const t = useTranslations("Contact");

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative isolate scroll-mt-24 overflow-hidden border-t border-amber-400/30 bg-[#020714] text-white"
    >
      <div className="mx-auto grid max-w-[1920px] gap-6 px-5 py-16 sm:gap-8 sm:px-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-center md:gap-10 md:py-20 xl:min-h-[clamp(30rem,35.6vw,47rem)] xl:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] xl:gap-x-[1.25vw] xl:px-[4vw] xl:py-[clamp(3rem,4vw,5rem)]">

        <div className="contents md:relative md:z-10 md:block md:min-w-0">
          <div className="order-1 min-w-0 md:order-0">
            <div className="mb-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-cyan-400 sm:text-sm">
              <span
                className="h-px w-8 shrink-0 bg-amber-400 sm:w-12"
                aria-hidden="true"
              />
              <span>{t("eyebrow")}</span>
              <span
                className="h-px w-8 shrink-0 bg-amber-400 sm:w-12"
                aria-hidden="true"
              />
            </div>

            <h2
              id="contact-heading"
              className="text-[clamp(2rem,4.5vw,3rem)] font-bold leading-[1.13] tracking-tight xl:text-[clamp(2rem,2.85vw,3.75rem)]"
            >
              <span className="block">{t("headingLead")}</span>
              <span className="block">{t("heading")}</span>
            </h2>

            <p className="mt-5 max-w-3xl text-base leading-relaxed text-amber-400 sm:text-lg xl:text-[clamp(1rem,1.25vw,1.35rem)]">
              {t("description")}
            </p>
          </div>

          <div className="relative z-10 order-3 grid grid-cols-2 gap-3 md:order-0 md:mt-8 md:flex md:flex-wrap xl:gap-4">
            <ContactOptions
              className="min-w-0 flex-1"
              triggerLabel={t("callNow")}
              triggerClassName="inline-flex h-full min-h-11 w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-amber-400 px-2 py-2 text-center text-xs font-bold leading-snug text-slate-950 shadow-[0_8px_24px_rgba(245,158,11,0.16)] transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 min-[380px]:text-sm md:min-w-auto md:text-sm lg:px-4 lg:py-2.5 lg:text-base"
            >
              <Phone
                size={23}
                fill="currentColor"
                className="shrink-0 text-cyan-400"
                aria-hidden="true"
              />

              <span className="min-w-0">{t("callNow")}</span>
            </ContactOptions>

            <a
              href={contact.smsHref}
              className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-amber-400 bg-slate-950/60 px-2 py-2 text-center text-xs font-bold leading-snug text-cyan-400 transition-colors hover:bg-amber-400/10 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 min-[380px]:text-sm md:min-w-auto md:text-sm lg:px-4 lg:py-2.5 lg:text-base"
            >
              <MessageSquare
                size={18}
                className="shrink-0"
                aria-hidden="true"
              />

              <span className="min-w-0">{t("sendRequest")}</span>
            </a>

            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="col-span-2 inline-flex min-h-10 items-center justify-center gap-2 text-center text-sm font-semibold text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 md:basis-full md:justify-start md:text-start"
            >
              <MessageCircle size={19} className="shrink-0" aria-hidden="true" />
              {t("whatsappAvailable")}
            </a>
          </div>
        </div>

        <div className="relative order-2 -mx-5 aspect-6/5 overflow-hidden sm:-mx-8 sm:aspect-16/10 md:order-0 md:mx-0 md:aspect-4/3 md:rounded-2xl md:border md:border-white/10 xl:pointer-events-none xl:absolute xl:inset-0 xl:aspect-auto xl:rounded-none xl:border-0">
          <Image
            src="/images/contact/contact-bg.webp"
            alt=""
            fill
            sizes="(min-width: 1280px) 100vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover object-[62%_50%] xl:object-center xl:scale-[1.15] xl:translate-x-[6.5%] rtl:xl:scale-x-[-1.15] rtl:xl:scale-y-[1.15] rtl:xl:-translate-x-6.5%"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-linear-to-b from-[#020714] to-transparent md:hidden"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-[#020714] to-transparent md:hidden"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-[#020714]/95 from-0% via-[#020714]/75 via-34% to-transparent to-53% xl:block rtl:bg-linear-to-l"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-linear-to-t from-[#020714]/85 via-transparent to-[#020714]/25 xl:block"
          />
        </div>
      </div>
    </section>
  );
}
