"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import GalleryGrid from "./GalleryGrid";
import { featuredPhoto, type GalleryPhoto } from "./gallery.data";

export default function Gallery() {
  const t = useTranslations("Gallery");

  const [selectedPhoto, setSelectedPhoto] =
    useState<GalleryPhoto>(featuredPhoto);

  const getAlt = (photo: GalleryPhoto) => t(`alts.${photo.altKey}`);

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className="bg-[#020714] px-4 py-20 text-white md:px-8 md:py-28"
    >
      <div className="mx-auto max-w-6xl">
        {/* Naslov sekcije */}
        <div className="mb-10 text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-amber-400">
            {t("eyebrow")}
          </p>

          <h2
            id="gallery-heading"
            className="text-4xl font-extrabold md:text-6xl"
          >
            {t("heading")}
          </h2>

          <div className="mx-auto mt-5 h-0.5 w-24 bg-amber-400" />
        </div>

        {/* Velika odabrana fotografija */}

        <div
          className="
            relative mb-3 aspect-16/10
            overflow-hidden rounded-2xl
            border border-amber-400/40
            bg-slate-950
            shadow-[0_0_30px_rgba(245,158,11,0.12)]
            md:mb-6 md:aspect-auto
            md:h-[50svh] md:min-h-70 md:max-h-160
          "
        >
          <Image
            key={selectedPhoto.id}
            src={selectedPhoto.src}
            alt={getAlt(selectedPhoto)}
            fill
            sizes="(max-width: 768px) 100vw, 1152px"
            className="object-contain md:object-cover"
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/70 to-transparent" />
        </div>

        {/* Animirani grid */}
        <GalleryGrid
          selectedPhotoId={selectedPhoto.id}
          onSelect={setSelectedPhoto}
          getAlt={getAlt}
        />
      </div>
    </section>
  );
}
