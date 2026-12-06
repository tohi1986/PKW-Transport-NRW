import type { Metadata } from "next";
import "../globals.css";
import { getLocaleMetadata } from "@/lib/metadata";
import SiteHeader from "@/components/header/SiteHeader";
import { AssistantProvider } from "@/components/assistant/AssistantProvider";
import VehicleTrackingProvider from "@/components/map/VehicleTrackingProvider";
import AnimationController from "@/components/header/AnimationController";
import Footer from "@/components/footer/Footer";
import { spaceGrotesk, barlow } from "../fonts";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";


type LocaleParams = {
  params: Promise<{ locale: string }>;
};

type LayoutProps = LocaleParams & {
  children: React.ReactNode;
};

export async function generateMetadata({
  params,
}: LocaleParams): Promise<Metadata> {
  const { locale } = await params;

  return getLocaleMetadata(locale);
}



export default async function RootLayout({ children, params }: LayoutProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body
        className={`${spaceGrotesk.variable} ${barlow.variable} relative min-h-dvh bg-black text-white`}
      >
        <NextIntlClientProvider>
          <VehicleTrackingProvider>
            <AnimationController>
              <main id="home" className="relative z-0 w-full min-h-dvh">
                {children}
              </main>
              <AssistantProvider>
                <SiteHeader />
              </AssistantProvider>
            </AnimationController>
          </VehicleTrackingProvider>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
