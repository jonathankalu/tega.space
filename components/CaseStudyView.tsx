"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { PortfolioItem } from "@/lib/types";

interface NavSection {
  id: string;
  name: string;
}

function renderFormattedParagraph(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <span key={idx} className="text-primary font-medium">
          {part.slice(2, -2)}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function StepIndicator({
  sections,
  activeIndex,
}: {
  sections: NavSection[];
  activeIndex: number;
}) {
  const scrollTo = (index: number) => {
    const targetIndex =
      index === activeIndex ? (index + 1) % sections.length : index;
    const target = sections[targetIndex];
    const element = document.getElementById(target.id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <nav
      className="flex items-end gap-[19px] h-8 pb-1"
      aria-label="Screens navigator"
    >
      {sections.map((section, index) => {
        const isCurrent = index === activeIndex;
        const isCompleted = index < activeIndex;

        return (
          <button
            key={section.id}
            type="button"
            onClick={() => scrollTo(index)}
            aria-label={`Jump to ${section.name}`}
            title={`${section.name} (Screen ${index + 1} of ${sections.length})`}
            className="group/indicator flex items-end h-8 px-[3px] py-0 cursor-pointer focus:outline-none transition-transform hover:scale-110"
          >
            <div
              className={`w-[1px] transition-all duration-300 ${
                isCurrent
                  ? "h-8 bg-indicator-active"
                  : isCompleted
                  ? "h-4 bg-indicator-completed group-hover/indicator:h-6"
                  : "h-4 bg-indicator-upcoming group-hover/indicator:h-6 group-hover/indicator:bg-indicator-active"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}

function CaseStudyScreen({
  src,
  alt,
  isCompact,
  priority,
}: {
  src: string;
  alt: string;
  isCompact: boolean;
  priority: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View ${alt} full size`}
        className={`group/img relative w-full rounded-xl overflow-hidden shadow-sm border border-border/60 bg-background cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          isCompact ? "max-w-[554px]" : ""
        }`}
      >
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="w-full h-auto block [image-rendering:-webkit-optimize-contrast]"
        />
        <span className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-md text-[11px] font-medium bg-black/70 text-white opacity-0 group-hover/img:opacity-100 transition-opacity">
          Click to zoom
        </span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md cursor-zoom-out"
          >
            <div
              className="relative max-w-[96vw] max-h-[94vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={src}
                alt={alt}
                className="max-w-[96vw] max-h-[92vh] w-auto h-auto object-contain rounded-xl shadow-2xl bg-white"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close full size image"
                className="absolute top-3 right-3 text-white bg-black/65 hover:bg-black/90 rounded-full p-2 transition-colors cursor-pointer"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export function CaseStudyView({ item }: { item: PortfolioItem }) {
  const caseStudy = item.caseStudy;
  const sections = caseStudy?.sections ?? [];

  const navSections: NavSection[] = [
    { id: "overview", name: "Overview" },
    ...sections.map((s) => ({ id: s.id, name: s.heading })),
    { id: "footer", name: "Portfolio" },
  ];

  const liveUrl =
    caseStudy?.liveUrl?.trim() || item.externalUrl?.trim() || "";

  return (
    <div className="flex flex-col items-center min-h-screen text-foreground bg-background transition-colors duration-300">
      <main className="flex flex-col w-full max-w-[690px] px-4 md:px-0 pt-16 md:pt-[121px] pb-[94px] gap-10">
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between w-full">
          <Link
            href="/#projects"
            className="flex items-center gap-2 py-2 text-muted hover:text-primary transition-colors group"
          >
            <svg
              width="5"
              height="10"
              viewBox="0 0 5 10"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="transition-transform group-hover:-translate-x-0.5"
            >
              <path
                d="M4 1L1 5L4 9"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-sm font-normal">Back</span>
          </Link>

          <a
            href={liveUrl || "#"}
            target={liveUrl ? "_blank" : undefined}
            rel={liveUrl ? "noopener noreferrer" : undefined}
            onClick={!liveUrl ? (e) => e.preventDefault() : undefined}
            className={`flex items-center gap-2 px-2 py-1 text-muted hover:text-primary transition-colors rounded-lg ${
              !liveUrl ? "opacity-60 cursor-default" : ""
            }`}
          >
            <svg
              width="8"
              height="11"
              viewBox="0 0 8 11"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="flex-shrink-0"
            >
              <path
                d="M0.383721 7.03488C0.383721 5.05693 1.98717 3.45349 3.96512 3.45349C5.94307 3.45349 7.54651 5.05693 7.54651 7.03488C7.54651 9.01284 5.94307 10.6163 3.96512 10.6163C1.98717 10.6163 0.383721 9.01284 0.383721 7.03488Z"
                fill="#D4D4D4"
                stroke="#737373"
                strokeWidth="0.767442"
                className="dark:fill-[#262626] dark:stroke-[#A1A1A1]"
              />
              <path
                d="M6.26744 4.22093V2.68605C6.26744 1.41451 5.23667 0.383721 3.96512 0.383721C2.69358 0.383721 1.66279 1.41451 1.66279 2.68605V4.22093"
                stroke="#737373"
                strokeWidth="0.767442"
                strokeLinecap="round"
                className="dark:stroke-[#A1A1A1]"
              />
              <path
                d="M3.00581 7.03488H2.94186M3.06977 7.03488C3.06977 7.10554 3.01252 7.16279 2.94186 7.16279C2.87122 7.16279 2.81395 7.10554 2.81395 7.03488C2.81395 6.96423 2.87122 6.90698 2.94186 6.90698C3.01252 6.90698 3.06977 6.96423 3.06977 7.03488Z"
                stroke="#737373"
                strokeWidth="0.767442"
                strokeLinecap="round"
                className="dark:stroke-[#A1A1A1]"
              />
              <path
                d="M5.05233 7.03488H4.98837M5.11628 7.03488C5.11628 7.10554 5.05903 7.16279 4.98837 7.16279C4.91772 7.16279 4.86047 7.10554 4.86047 7.03488C4.86047 6.96423 4.91772 6.90698 4.98837 6.90698C5.05903 6.90698 5.11628 6.96423 5.11628 7.03488Z"
                stroke="#737373"
                strokeWidth="0.767442"
                strokeLinecap="round"
                className="dark:stroke-[#A1A1A1]"
              />
            </svg>
            <span className="text-sm">live site</span>
          </a>
        </div>

        {/* Section 0: Overview / Hero */}
        <div id="overview" className="flex flex-col gap-6 w-full scroll-mt-20">
          <div className="flex flex-col gap-3 w-full">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-3xl md:text-[32px] font-semibold text-primary tracking-[0.003em]">
                {item.title}
              </h1>
              {item.status === "in_progress" && (
                <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border border-border text-muted">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  In progress
                </span>
              )}
            </div>
            {(caseStudy?.tagline || item.subtitle) && (
              <p className="text-lg md:text-xl font-medium text-heading tracking-[0.002em]">
                {caseStudy?.tagline || item.subtitle}
              </p>
            )}
          </div>

          {caseStudy?.overviewParagraphs &&
            caseStudy.overviewParagraphs.length > 0 && (
              <div className="flex flex-col gap-5 w-full text-base text-muted leading-relaxed">
                {caseStudy.overviewParagraphs.map((paragraph, index) => (
                  <p key={index}>{renderFormattedParagraph(paragraph)}</p>
                ))}
              </div>
            )}
        </div>

        {/* Dynamic Case Study Sections */}
        {sections.map((section, idx) => {
          const isCompact =
            item.slug !== "boba-ai" && section.imageSize === "compact";
          const stepIndex = idx + 1;

          return (
            <div
              key={section.id || idx}
              id={section.id}
              className="flex flex-col gap-8 w-full pt-4 scroll-mt-20"
            >
              <div className="flex flex-col gap-6 w-full">
                <h2 className="text-xl font-medium text-heading">
                  {section.heading}
                </h2>
                {section.paragraphs && section.paragraphs.length > 0 && (
                  <div className="flex flex-col gap-4 text-base text-muted leading-relaxed">
                    {section.paragraphs.map((paragraph, pIdx) => (
                      <p key={pIdx}>{renderFormattedParagraph(paragraph)}</p>
                    ))}
                  </div>
                )}
              </div>

              {section.imageUrl && (
                <div
                  className={`flex flex-col gap-4 w-full ${
                    isCompact ? "items-center" : ""
                  }`}
                >
                  <div
                    className={`flex justify-start w-full ${
                      isCompact ? "max-w-[554px]" : ""
                    }`}
                  >
                    <StepIndicator
                      sections={navSections}
                      activeIndex={stepIndex}
                    />
                  </div>
                  <CaseStudyScreen
                    src={section.imageUrl}
                    alt={section.imageAlt || `${item.title} - ${section.heading}`}
                    isCompact={isCompact}
                    priority={idx === 0}
                  />
                </div>
              )}
            </div>
          );
        })}

        {/* Footer Navigation */}
        <div
          id="footer"
          className="flex items-center justify-between w-full pt-8 pb-4 border-t border-border scroll-mt-20"
        >
          <Link
            href="/#projects"
            className="flex items-center gap-2 py-2 text-muted hover:text-primary transition-colors group"
          >
            <svg
              width="6"
              height="10"
              viewBox="0 0 6 10"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="transition-transform group-hover:-translate-x-0.5"
            >
              <path
                d="M5 1L1 5L5 9"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-sm font-normal">Back to portfolio</span>
          </Link>

          <div className="flex items-center gap-1.5 text-xs text-muted">
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="6"
                cy="6"
                r="5"
                stroke="currentColor"
                strokeWidth="1"
              />
              <path
                d="M7.5 4.5C7.2 4.2 6.7 4 6 4C4.9 4 4 4.9 4 6C4 7.1 4.9 8 6 8C6.7 8 7.2 7.8 7.5 7.5"
                stroke="currentColor"
                strokeWidth="1"
                strokeLinecap="round"
              />
            </svg>
            <span>2026 Amenah Tegha</span>
          </div>
        </div>
      </main>
    </div>
  );
}
