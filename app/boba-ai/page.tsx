import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyView } from "@/components/CaseStudyView";
import { getCachedPortfolioItemBySlug } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const item = await getCachedPortfolioItemBySlug("boba-ai");
  if (!item) return { title: "Boba AI" };
  return {
    title: item.title,
    description:
      item.caseStudy?.tagline ||
      item.subtitle ||
      `${item.title} case study by Tegha.`,
    openGraph: {
      title: `${item.title} — Tegha`,
      description: item.caseStudy?.tagline || item.subtitle,
      images: item.coverImage ? [{ url: item.coverImage }] : undefined,
    },
  };
}

export default async function BobaAiCaseStudyPage() {
  const item = await getCachedPortfolioItemBySlug("boba-ai");

  if (!item) {
    notFound();
  }

  return <CaseStudyView item={item} />;
}
