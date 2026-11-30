import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyView } from "@/components/CaseStudyView";
import { getCachedPortfolioItemBySlug } from "@/lib/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getCachedPortfolioItemBySlug(slug);
  if (!item) return { title: "Case Study" };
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

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getCachedPortfolioItemBySlug(slug);

  if (!item || !item.hasCaseStudy || !item.caseStudy) {
    notFound();
  }

  return <CaseStudyView item={item} />;
}
