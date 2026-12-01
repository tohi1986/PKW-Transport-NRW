import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function Footer() {
  const t = useTranslations("Footer");

  const navigation = [
    { href: "/#services" as const, label: t("services") },
    { href: "/#gallery" as const, label: t("gallery") },
    { href: "/#contact" as const, label: t("contact") },
  ];

  return (
    <footer className="relative border-t border-amber-400/50 bg-[#01040d] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-amber-400 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-5 pb-24 pt-12 md:px-8 md:pb-12">
        <div className="flex flex-col gap-10 md:flex-row md:items-center md:justify-between">
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label={t("home")}
              className="inline-flex rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
            >
              <Image
                src="/images/Logo01.png"
                alt="PKW Transport NRW"
                width={2172}
                height={724}
                sizes="(max-width: 640px) 180px, 224px"
                className="h-auto w-45 sm:w-56"
              />
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              {t("tagline")}
            </p>
          </div>

          <nav aria-label={t("navigationLabel")}>
            <ul className="flex flex-wrap gap-x-7 gap-y-4">
              {navigation.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm font-bold text-slate-200 transition-colors hover:text-amber-400 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:justify-between">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <p>{t("location")}</p>
        </div>
      </div>
    </footer>
  );
}
