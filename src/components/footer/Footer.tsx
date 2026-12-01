import Image from "next/image";
import { useTranslations } from "next-intl";
import { MessageSquare, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { contact } from "@/components/contact/contact.data";

export default function Footer() {
  const t = useTranslations("Footer");
  const tContact = useTranslations("Contact");

  const navigation = [
    { href: "/" as const, label: t("navHome") },
    { href: "/#services" as const, label: t("services") },
    { href: "/#gallery" as const, label: t("gallery") },
    { href: "/#contact" as const, label: t("contact") },
  ];

  const contactLinks = [
    { href: contact.phoneHref, icon: Phone, label: tContact("callNow") },
    { href: contact.smsHref, icon: MessageSquare, label: tContact("sendRequest") },
  ];

  return (
    <footer className="relative bg-[#01040d] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-amber-400 shadow-[0_0_16px_4px_rgba(245,158,11,0.55)]"
      />

      <div className="mx-auto max-w-[1920px] px-5 pb-24 pt-9 sm:px-8 sm:pb-10 xl:px-[4vw] xl:pt-10">
        <div className="flex flex-col items-center gap-7 md:flex-row md:flex-wrap md:justify-between xl:flex-nowrap">
          <Link
            href="/"
            aria-label={t("home")}
            className="inline-flex shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
          >
            <Image
              src="/images/Logo01.png"
              alt="PKW Transport NRW"
              width={2172}
              height={724}
              sizes="(max-width: 640px) 192px, (max-width: 1280px) 224px, 272px"
              className="h-auto w-48 sm:w-56 xl:w-68"
            />
          </Link>

          <nav aria-label={t("navigationLabel")}>
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-3 xl:gap-x-8">
              {navigation.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-base font-medium text-slate-100 transition-colors hover:text-amber-400 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-3 xl:border-s xl:border-white/25 xl:ps-8">
            {contactLinks.map(({ href, icon: Icon, label }) => (
              <a
                key={href}
                href={href}
                aria-label={label}
                title={label}
                className="flex size-12 items-center justify-center rounded-lg border border-amber-400/80 text-cyan-400 transition-colors hover:bg-amber-400 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
              >
                <Icon size={24} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-7 flex flex-col items-center gap-2 border-t border-white/10 pt-5 text-center text-xs text-slate-400 sm:flex-row sm:justify-between sm:pr-20 sm:text-start">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <p className="font-bold text-cyan-400">{t("location")}</p>
        </div>
      </div>
    </footer>
  );
}
