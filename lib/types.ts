export type ItemCategory = "project" | "exploration";
export type ItemStatus = "published" | "in_progress";
export type SectionImageSize = "wide" | "compact";

export interface CaseStudySection {
  id: string;
  heading: string;
  paragraphs: string[];
  imageUrl?: string;
  imageAlt?: string;
  imageSize?: SectionImageSize;
}

export interface CaseStudyData {
  tagline: string;
  liveUrl?: string;
  overviewParagraphs: string[];
  sections: CaseStudySection[];
}

export interface PortfolioItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: ItemCategory;
  status: ItemStatus;
  coverImage: string;
  coverHeight: number;
  externalUrl?: string;
  hasCaseStudy: boolean;
  caseStudy: CaseStudyData | null;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PortfolioItemInput {
  slug: string;
  title: string;
  subtitle: string;
  category: ItemCategory;
  status: ItemStatus;
  coverImage: string;
  coverHeight?: number;
  externalUrl?: string;
  hasCaseStudy: boolean;
  caseStudy?: CaseStudyData | null;
  sortOrder?: number;
}
