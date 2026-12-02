
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import GalleryCard from "./GalleryCard";
import {
  galleryPhotos,
  type GalleryPhoto,
} from "./gallery.data";

import styles from "./GalleryGrid.module.css";

type GalleryGridProps = {
  selectedPhotoId: string;
  onSelect: (photo: GalleryPhoto) => void;
  getAlt: (photo: GalleryPhoto) => string;
};

type Frame = {
  current: number;
  previous: number | null;
  revision: number;
};

// Početne fotografije za šest prozora
const starts = [0, 2, 4, 6, 8, 10];

// Brzina domino vala
const DOMINO_DELAY = 200;

// Pauza između početaka valova
const WAVE_INTERVAL = 10000;

// Prvi val nakon ulaska galerije u ekran
const FIRST_WAVE_DELAY = 1500;

export default function GalleryGrid({
  selectedPhotoId,
  onSelect,
  getAlt,
}: GalleryGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  const [isVisible, setIsVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [motionAllowed, setMotionAllowed] = useState(true);

  const [frames, setFrames] = useState<Frame[]>(() =>
    starts.map((start) => ({
      current: start,
      previous: null,
      revision: 0,
    })),
  );

  // Pratimo je li galerija vidljiva na ekranu
  useEffect(() => {
    const element = gridRef.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // Pauza kada korisnik napusti tab
  useEffect(() => {
    const handleVisibility = () => {
      setPageVisible(!document.hidden);
    };

    handleVisibility();

    document.addEventListener(
      "visibilitychange",
      handleVisibility,
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility,
      );
    };
  }, []);

  // Poštujemo reduced-motion postavku
  useEffect(() => {
    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const handleChange = () => {
      setMotionAllowed(!motion.matches);
    };

    handleChange();

    motion.addEventListener("change", handleChange);

    return () => {
      motion.removeEventListener(
        "change",
        handleChange,
      );
    };
  }, []);

  // Jedan timer pokreće cijeli domino val
  useEffect(() => {
    if (!isVisible || !pageVisible || !motionAllowed) {
      return;
    }

    const timeouts = new Set<number>();

    const startWave = () => {
      starts.forEach((_, slotIndex) => {
        const timeout = window.setTimeout(() => {
          timeouts.delete(timeout);

          // Nasumičan odabir bez ponavljanja već vidljivih slika.
          // Math.random je izvan React state updatera.
          const random = Math.random();

          setFrames((previousFrames) => {
            const occupied = new Set(
              previousFrames.flatMap((frame) =>
                frame.previous === null
                  ? [frame.current]
                  : [frame.current, frame.previous],
              ),
            );

            const available = galleryPhotos
              .map((_, photoIndex) => photoIndex)
              .filter((photoIndex) => !occupied.has(photoIndex));

            if (available.length === 0) {
              return previousFrames;
            }

            const nextPhoto =
              available[Math.floor(random * available.length)];

            return previousFrames.map((frame, index) => {
              if (index !== slotIndex) {
                return frame;
              }

              return {
                previous: frame.current,
                current: nextPhoto,
                revision: frame.revision + 1,
              };
            });
          });
        }, slotIndex * DOMINO_DELAY);

        timeouts.add(timeout);
      });
    };

    // Prvi val
    const firstWave = window.setTimeout(
      startWave,
      FIRST_WAVE_DELAY,
    );

    // Sljedeći valovi
    const interval = window.setInterval(
      startWave,
      WAVE_INTERVAL,
    );

    return () => {
      window.clearTimeout(firstWave);
      window.clearInterval(interval);

      timeouts.forEach((timeout) => {
        window.clearTimeout(timeout);
      });

      timeouts.clear();
    };
  }, [isVisible, pageVisible, motionAllowed]);

  return (
    <div
      ref={gridRef}
      className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4"
    >
      {frames.map((frame, index) => {
        const currentPhoto =
          galleryPhotos[frame.current];

        const previousPhoto =
          frame.previous === null
            ? null
            : galleryPhotos[frame.previous];

        return (
          <div
            key={index}
            className="relative aspect-video overflow-hidden rounded-xl"
          >
            {/* Nova fotografija */}
            <GalleryCard
              photo={currentPhoto}
              alt={getAlt(currentPhoto)}
              isSelected={
                selectedPhotoId === currentPhoto.id
              }
              onSelect={onSelect}
            />

            {/* Stara fotografija glatko izlazi */}
            {previousPhoto && (
              <div
                key={frame.revision}
                aria-hidden="true"
                className={styles.fadeOut}
                onAnimationEnd={() => {
                  setFrames((currentFrames) =>
                    currentFrames.map((item, i) => {
                      if (
                        i !== index ||
                        item.revision !== frame.revision
                      ) {
                        return item;
                      }

                      return {
                        ...item,
                        previous: null,
                      };
                    }),
                  );
                }}
              >
                <Image
                  src={previousPhoto.src}
                  alt=""
                  fill
                  sizes="(max-width: 639px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>
            )}

            {/* Amber border prati promjenu fotografije */}
            {previousPhoto && (
              <span
                key={`border-${frame.revision}`}
                aria-hidden="true"
                className={styles.waveBorder}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
