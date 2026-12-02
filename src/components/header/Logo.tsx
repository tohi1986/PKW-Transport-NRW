import Image from "next/image";
import { useTranslations } from "next-intl";

export default function Logo() {
  const t = useTranslations("Footer");

  return (
    <a
      href="#home"
      aria-label={`PKW Transport NRW – ${t("home")}`}
      className="relative z-10 shrink-0"
    >
      <Image
        src="/images/logo.webp"
        alt="PKW Transport NRW"
        width={1086}
        height={362}
        sizes="(min-width: 768px) 224px, (min-width: 640px) 192px, (min-width: 390px) 144px, (min-width: 350px) 128px, 112px"
        priority
        className="block h-auto w-28 min-[350px]:w-32 min-[390px]:w-36 sm:w-48 md:w-56 lg:w-56"
      />
    </a>
  );
}
