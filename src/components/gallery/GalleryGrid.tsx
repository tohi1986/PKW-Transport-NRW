
"use client";

import { useEffect, useRef, useState } from "react";
import GalleryCard from "./GalleryCard";
import { galleryPhotos, type GalleryPhoto } from "./gallery.data";
import styles from "./GalleryGrid.module.css";

type GalleryGridProps = {
  selectedPhotoId: string;
  onSelect: (photo: GalleryPhoto) => void;
  getAlt: (photo: GalleryPhoto) => string;
};


const slots = [
  { start: 0, interval: 16000, direction: "up" },
  { start: 2, interval: 21000, direction: "right" },
  { start: 4, interval: 26000, direction: "down" },
  { start: 6, interval: 19000, direction: "left" },
  { start: 8, interval: 24000, direction: "up" },
  { start: 10, interval: 29000, direction: "right" },
] as const;


export default function GalleryGrid({
  selectedPhotoId,
  onSelect,
  getAlt,
}: GalleryGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  const [isVisible, setIsVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [motionAllowed, setMotionAllowed] = useState(true);

  const [steps, setSteps] = useState<number[]>(
    () => slots.map(() => 0)
  );

  // Pratimo je li galerija vidljiva na ekranu.
  useEffect(() => {
    const element = gridRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // Zaustavimo izmjene kada korisnik napusti tab.
  useEffect(() => {
    const handleVisibility = () => {
      setPageVisible(!document.hidden);
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, []);

  // Poštujemo postavku za smanjene animacije.
  useEffect(() => {
    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const handleMotionChange = () => {
      setMotionAllowed(!motion.matches);
    };

    motion.addEventListener("change", handleMotionChange);

    return () => {
      motion.removeEventListener(
        "change",
        handleMotionChange
      );
    };
  }, []);

  // Svaki prozor mijenja fotografiju svojim tempom.
  useEffect(() => {
    if (
      !isVisible ||
      !pageVisible ||
      document.hidden ||
      !motionAllowed ||
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      return;
    }

    const timers = slots.map((slot, slotIndex) =>
      window.setInterval(() => {
        setSteps((previous) =>
          previous.map((step, index) =>
            index === slotIndex ? step + 1 : step
          )
        );
      }, slot.interval)
    );

    return () => {
      timers.forEach((timer) => window.clearInterval(timer));
    };
  }, [isVisible, pageVisible, motionAllowed]);

  return (
    <div
      ref={gridRef}
      className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4"
    >
      {slots.map((slot, index) => {
        const photoIndex =
          (slot.start + steps[index]) % galleryPhotos.length;

        const photo = galleryPhotos[photoIndex];

        return (
          <div
            key={index}
            className="overflow-hidden rounded-xl"
          >
            <div
              key={photo.id}
              className={styles[slot.direction]}
            >
              <GalleryCard
                photo={photo}
                alt={getAlt(photo)}
                isSelected={selectedPhotoId === photo.id}
                onSelect={onSelect}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
