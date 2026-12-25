"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { CaseStudyLink } from "./CaseStudyLink";
import type { PortfolioItem } from "@/lib/types";

type TabKey = "projects" | "explorations";

interface ProjectsTabsProps {
  items: PortfolioItem[];
}

function getCaseStudyHref(item: PortfolioItem): string | null {
  if (!item.hasCaseStudy || item.status === "in_progress") return null;
  return item.slug === "boba-ai" ? "/boba-ai" : `/projects/${item.slug}`;
}

function getViewHref(item: PortfolioItem): string | null {
  if (item.status === "in_progress") return null;
  const url = item.externalUrl?.trim() || item.caseStudy?.liveUrl?.trim() || "";
  return url || null;
}

function PortfolioCard({ item }: { item: PortfolioItem }) {
  const caseStudyHref = getCaseStudyHref(item);
  const viewHref = !caseStudyHref ? getViewHref(item) : null;
  const label = item.subtitle ? `${item.title}  -  ${item.subtitle}` : item.title;
  const coverStyle = {
    "--cover-h": `${item.coverHeight || 496}px`,
  } as CSSProperties;

  return (
    <div className="flex flex-col w-full md:max-w-[569px] md:mx-auto group">
      {caseStudyHref ? (
        <Link
          href={caseStudyHref}
          style={coverStyle}
          className="relative w-full h-[319px] md:h-[var(--cover-h)] rounded-[8px] overflow-hidden block cursor-pointer"
        >
          <Image
            src={item.coverImage}
            alt={item.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
        </Link>
      ) : viewHref ? (
        <a
          href={viewHref}
          target="_blank"
          rel="noopener noreferrer"
          style={coverStyle}
          className="relative w-full h-[319px] md:h-[var(--cover-h)] rounded-[8px] overflow-hidden block cursor-pointer"
        >
          <Image
            src={item.coverImage}
            alt={item.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
        </a>
      ) : (
        <div
          style={coverStyle}
          className="relative w-full h-[319px] md:h-[var(--cover-h)] rounded-[8px] overflow-hidden"
        >
          <Image
            src={item.coverImage}
            alt={item.title}
            fill
            className="object-cover"
          />
        </div>
      )}

      <div className="flex justify-between items-center gap-3 py-4 text-muted text-sm bg-transparent group-hover:text-primary transition-colors">
        {caseStudyHref ? (
          <Link
            href={caseStudyHref}
            className="whitespace-pre-wrap hover:underline truncate"
          >
            {label}
          </Link>
        ) : viewHref ? (
          <a
            href={viewHref}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-pre-wrap hover:underline truncate"
          >
            {label}
          </a>
        ) : (
          <span className="whitespace-pre-wrap truncate">{label}</span>
        )}

        {item.status === "in_progress" ? (
          <div className="flex items-center gap-1.5 text-sm text-muted flex-shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
            </span>
            <span>In Progress</span>
          </div>
        ) : caseStudyHref ? (
          <CaseStudyLink href={caseStudyHref} />
        ) : viewHref ? (
          <a
            href={viewHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1 text-sm text-muted group-hover:text-primary transition-colors flex-shrink-0"
          >
            <span>View</span>
            <span className="w-[18px] h-[18px] flex items-center justify-center flex-shrink-0">
              <Image
                src="/assets/cs-arrow.svg"
                alt="View"
                width={10}
                height={10}
                className="transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
              />
            </span>
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectsTabs({ items }: ProjectsTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("projects");

  const projects = items.filter((item) => item.category === "project");
  const explorations = items.filter((item) => item.category === "exploration");

  return (
    <div id="projects" className="flex flex-col gap-7 w-full scroll-mt-24">
      {/* Tabs */}
      <div className="flex gap-5 items-center">
        <button
          type="button"
          className="flex items-center gap-1.5 cursor-pointer group focus:outline-none"
          onClick={() => setActiveTab("projects")}
        >
          <div
            className={`w-1.5 h-1.5 min-w-[6px] min-h-[6px] flex-shrink-0 rounded-full transition-colors ${
              activeTab === "projects"
                ? "bg-primary"
                : "bg-transparent group-hover:bg-primary/50"
            }`}
          />
          <span
            className={`text-sm transition-colors ${
              activeTab === "projects"
                ? "text-primary"
                : "text-muted group-hover:text-primary"
            }`}
          >
            Projects
          </span>
        </button>

        <button
          type="button"
          className="flex items-center gap-1.5 cursor-pointer group focus:outline-none"
          onClick={() => setActiveTab("explorations")}
        >
          <div
            className={`w-1.5 h-1.5 min-w-[6px] min-h-[6px] flex-shrink-0 rounded-full transition-colors ${
              activeTab === "explorations"
                ? "bg-primary"
                : "bg-transparent group-hover:bg-primary/50"
            }`}
          />
          <span
            className={`text-sm transition-colors ${
              activeTab === "explorations"
                ? "text-primary"
                : "text-muted group-hover:text-primary"
            }`}
          >
            Explorations
          </span>
        </button>
      </div>

      {/* Projects Content */}
      <div
        className={`flex-col gap-4 w-full transition-opacity duration-300 ${
          activeTab === "projects" ? "flex opacity-100" : "hidden opacity-0"
        }`}
      >
        {projects.length > 0 ? (
          projects.map((item) => <PortfolioCard key={item.id} item={item} />)
        ) : (
          <p className="text-sm text-muted py-6">No projects yet.</p>
        )}
      </div>

      {/* Explorations Content */}
      <div
        className={`flex-col gap-4 w-full transition-opacity duration-300 ${
          activeTab === "explorations" ? "flex opacity-100" : "hidden opacity-0"
        }`}
      >
        {explorations.length > 0 ? (
          explorations.map((item) => <PortfolioCard key={item.id} item={item} />)
        ) : (
          <p className="text-sm text-muted py-6">No explorations yet.</p>
        )}
      </div>
    </div>
  );
}
