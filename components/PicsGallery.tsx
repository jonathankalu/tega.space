"use client";

import { useState } from "react";

const PICS = [
  { src: "/assets/pics/1.jpeg", alt: "Pic 1" },
  { src: "/assets/pics/2.jpeg", alt: "Pic 2" },
  { src: "/assets/pics/3.jpeg", alt: "Pic 3" },
  { src: "/assets/pics/4.jpeg", alt: "Pic 4" },
  { src: "/assets/pics/5.jpeg", alt: "Pic 5" },
  { src: "/assets/pics/6.jpeg", alt: "Pic 6" },
];

export function PicsGallery() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <div
      className="flex gap-1.5 w-full h-[190px]"
      onMouseLeave={() => setActiveIndex(null)}
    >
      {PICS.map((pic, index) => {
        const isActive = activeIndex === index;
        const hasActive = activeIndex !== null;

        return (
          <button
            key={pic.src}
            type="button"
            onMouseEnter={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
            onClick={() =>
              setActiveIndex((prev) => (prev === index ? null : index))
            }
            aria-label={`Expand ${pic.alt}`}
            aria-pressed={isActive}
            style={{
              flexGrow: isActive ? 3.5 : hasActive ? 0.65 : 1,
            }}
            className="relative h-full min-w-0 basis-0 overflow-hidden rounded-sm cursor-pointer focus:outline-none transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <img
              src={pic.src}
              alt={pic.alt}
              className={`w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? "scale-100" : "scale-[1.03]"
              }`}
              draggable={false}
            />
          </button>
        );
      })}
    </div>
  );
}
