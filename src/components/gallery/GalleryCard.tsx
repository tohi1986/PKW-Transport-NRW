
"use client";

import Image from "next/image";
import type { GalleryPhoto } from "./gallery.data";

type GalleryCardProps = {
  photo: GalleryPhoto;
  alt: string;
  isSelected?: boolean;
  onSelect: (photo: GalleryPhoto) => void;
};

export default function GalleryCard({
  photo,
  alt,
  isSelected = false,
  onSelect,
}: GalleryCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(photo)}
      aria-label={alt}
      className={`
        group relative block w-full overflow-hidden
        rounded-xl border bg-slate-950
        transition-colors duration-300
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-cyan-400
        ${
          isSelected
            ? "border-amber-400"
            : "border-amber-400/30 hover:border-amber-400/70"
        }
      `}
    >
      <div className="relative aspect-video w-full">
        <Image
          src={photo.src}
          alt={alt}
          fill
          sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
          className="
            object-cover
            transition-transform duration-500
            group-hover:scale-[1.03]
            motion-reduce:transition-none
          "
        />
      </div>
    </button>
  );
}
