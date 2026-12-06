
import Logo from "./Logo";
import { AssistantTrigger } from "@/components/assistant/AssistantProvider";
import LanguageSelector from "./LanguageSelector";
import { useTranslations, useLocale } from "next-intl";

export default function Navbar() {
  const t = useTranslations("Navbar");
  const locale = useLocale();

  const navItems = [
    { label: t("services"), href: "#services" },
    { label: t("assistant"), href: null },
  ];

  return (
    <header className="relative z-50 shrink-0 border-b border-amber-400/50 bg-slate-950/25 backdrop-blur-md">
      <nav aria-label={t("navigationLabel")}>
        <div className="w-full px-3 min-[390px]:px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-12 items-center justify-between gap-1 pt-0.5">
            <Logo />

            <div className="flex min-w-0 flex-nowrap items-center gap-1 min-[350px]:gap-2 sm:gap-5 lg:gap-10">
              {navItems.map((item, itemIndex) => {
                const animationTarget = `link${itemIndex + 1}`;
                const label = locale === "ar" ? (
                  <span style={{ "--char-index": 0 } as React.CSSProperties}>{item.label}</span>
                ) : (
                  item.label.split("").map((char, charIndex) => (
                    <span
                      key={charIndex}
                      style={{ "--char-index": charIndex } as React.CSSProperties}
                    >
                      {char === " " ? "\u00A0" : char}
                    </span>
                  ))
                );

                return item.href ? (
                  <a
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    className="amber-letter-anim nav-link"
                    data-anim-target={animationTarget}
                  >
                    {label}
                  </a>
                ) : (
                  <AssistantTrigger key="assistant" label={item.label} animationTarget={animationTarget}>
                    {label}
                  </AssistantTrigger>
                );
              })}

              <LanguageSelector />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
