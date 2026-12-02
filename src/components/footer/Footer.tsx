import Image from "next/image";
import { useTranslations } from "next-intl";

export default function Footer() {
  const t = useTranslations("Footer");

  const navigation = [
    { href: "#home", label: t("navHome") },
    { href: "#services", label: t("services") },
    { href: "#gallery", label: t("gallery") },
    { href: "#contact", label: t("contact") },
  ];

  return (
    <footer className="relative bg-[#01040d] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-amber-400 shadow-[0_0_16px_4px_rgba(245,158,11,0.55)]"
      />

      <div className="mx-auto max-w-[1920px] px-5 pb-24 pt-9 sm:px-8 sm:pb-10 xl:px-[4vw] xl:pt-10">
        <div className="flex flex-col items-center gap-7 md:flex-row md:flex-wrap md:justify-between xl:flex-nowrap">
          <a
            href="#home"
            aria-label={t("home")}
            className="inline-flex shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
          >
            <Image
              src="/images/logo.webp"
              alt="PKW Transport NRW"
              width={1086}
              height={362}
              sizes="(max-width: 1279px) 240px, 272px"
              className="h-auto w-60 max-w-full xl:w-68"
            />
          </a>

          <nav aria-label={t("navigationLabel")}>
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-3 xl:gap-x-8">
              {navigation.map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-base font-medium text-slate-100 transition-colors hover:text-amber-400 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-7 border-t border-white/10 pt-5 text-center text-xs text-slate-400">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
}
