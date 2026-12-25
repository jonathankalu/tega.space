import { neon } from "@neondatabase/serverless";
import { unstable_cache } from "next/cache";
import { SEED_PORTFOLIO_ITEMS } from "./seed-data";
import type {
  CaseStudyData,
  ItemCategory,
  ItemStatus,
  PortfolioItem,
  PortfolioItemInput,
} from "./types";

let schemaInitialized = false;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured. Add your Neon connection string to .env.local.");
  }
  return neon(url);
}

interface PortfolioRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: ItemCategory;
  status: ItemStatus;
  cover_image: string;
  cover_height: number;
  external_url?: string | null;
  has_case_study: boolean;
  case_study: CaseStudyData | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function mapRow(row: PortfolioRow): PortfolioItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    status: row.status,
    coverImage: row.cover_image,
    coverHeight: row.cover_height ?? 496,
    externalUrl: row.external_url || "",
    hasCaseStudy: Boolean(row.has_case_study),
    caseStudy: row.case_study ?? null,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function ensureSchema(): Promise<void> {
  if (schemaInitialized || !isDatabaseConfigured()) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS portfolio_items (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL CHECK (category IN ('project', 'exploration')),
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'in_progress')),
      cover_image TEXT NOT NULL,
      cover_height INTEGER NOT NULL DEFAULT 496,
      external_url TEXT NOT NULL DEFAULT '',
      has_case_study BOOLEAN NOT NULL DEFAULT FALSE,
      case_study JSONB,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    ALTER TABLE portfolio_items
    ADD COLUMN IF NOT EXISTS external_url TEXT NOT NULL DEFAULT '';
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_portfolio_items_category_status
    ON portfolio_items (category, status, sort_order);
  `;

  schemaInitialized = true;

  // Auto-seed existing items if table is empty so nothing is lost on first boot
  const countRows = await sql`SELECT COUNT(*)::int AS count FROM portfolio_items`;
  const count = Number(countRows[0]?.count ?? 0);
  if (count === 0) {
    await seedPortfolioItems();
  }
}

export async function seedPortfolioItems(): Promise<{ inserted: number; total: number }> {
  const sql = getSql();
  if (!schemaInitialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS portfolio_items (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL CHECK (category IN ('project', 'exploration')),
        status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'in_progress')),
        cover_image TEXT NOT NULL,
        cover_height INTEGER NOT NULL DEFAULT 496,
        has_case_study BOOLEAN NOT NULL DEFAULT FALSE,
        case_study JSONB,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    schemaInitialized = true;
  }

  let inserted = 0;

  for (const item of SEED_PORTFOLIO_ITEMS) {
    const result = await sql`
      INSERT INTO portfolio_items (
        slug,
        title,
        subtitle,
        category,
        status,
        cover_image,
        cover_height,
        has_case_study,
        case_study,
        sort_order
      )
      VALUES (
        ${item.slug},
        ${item.title},
        ${item.subtitle},
        ${item.category},
        ${item.status},
        ${item.coverImage},
        ${item.coverHeight},
        ${item.hasCaseStudy},
        ${item.caseStudy ? JSON.stringify(item.caseStudy) : null}::jsonb,
        ${item.sortOrder}
      )
      ON CONFLICT (slug) DO NOTHING
      RETURNING id;
    `;
    if (result.length > 0) inserted++;
  }

  return { inserted, total: SEED_PORTFOLIO_ITEMS.length };
}

export async function listPortfolioItems(filters?: {
  category?: ItemCategory;
  status?: ItemStatus;
}): Promise<PortfolioItem[]> {
  if (!isDatabaseConfigured()) {
    return SEED_PORTFOLIO_ITEMS.filter((item) => {
      if (filters?.category && item.category !== filters.category) return false;
      if (filters?.status && item.status !== filters.status) return false;
      return true;
    }).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  try {
    await ensureSchema();
    const sql = getSql();

    const rows = (await sql`
      SELECT *
      FROM portfolio_items
      ORDER BY sort_order ASC, created_at DESC
    `) as PortfolioRow[];

    return rows.map(mapRow).filter((item) => {
      if (filters?.category && item.category !== filters.category) return false;
      if (filters?.status && item.status !== filters.status) return false;
      return true;
    });
  } catch (err) {
    console.error("Failed to fetch portfolio items from Neon, falling back to seed data:", err);
    return SEED_PORTFOLIO_ITEMS;
  }
}

export async function getPortfolioItemBySlug(slug: string): Promise<PortfolioItem | null> {
  if (!isDatabaseConfigured()) {
    return SEED_PORTFOLIO_ITEMS.find((item) => item.slug === slug) ?? null;
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT * FROM portfolio_items WHERE slug = ${slug} LIMIT 1
    `) as PortfolioRow[];

    if (rows.length > 0) {
      return mapRow(rows[0]);
    }
    return null;
  } catch (err) {
    console.error(`Failed to fetch slug "${slug}" from Neon, falling back to seed data:`, err);
    return SEED_PORTFOLIO_ITEMS.find((item) => item.slug === slug) ?? null;
  }
}

export async function getPortfolioItemById(id: string): Promise<PortfolioItem | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM portfolio_items WHERE id = ${id} LIMIT 1
  `) as PortfolioRow[];
  return rows.length > 0 ? mapRow(rows[0]) : null;
}

export async function createPortfolioItem(input: PortfolioItemInput): Promise<PortfolioItem> {
  await ensureSchema();
  const sql = getSql();

  const coverHeight = input.coverHeight ?? (input.category === "project" ? 496 : 382);
  const sortOrder = input.sortOrder ?? 0;
  const externalUrl = input.externalUrl?.trim() ?? "";

  const rows = (await sql`
    INSERT INTO portfolio_items (
      slug,
      title,
      subtitle,
      category,
      status,
      cover_image,
      cover_height,
      external_url,
      has_case_study,
      case_study,
      sort_order
    )
    VALUES (
      ${input.slug},
      ${input.title},
      ${input.subtitle},
      ${input.category},
      ${input.status},
      ${input.coverImage},
      ${coverHeight},
      ${externalUrl},
      ${input.hasCaseStudy},
      ${input.caseStudy ? JSON.stringify(input.caseStudy) : null}::jsonb,
      ${sortOrder}
    )
    RETURNING *;
  `) as PortfolioRow[];

  return mapRow(rows[0]);
}

export async function updatePortfolioItem(
  id: string,
  input: Partial<PortfolioItemInput>
): Promise<PortfolioItem | null> {
  await ensureSchema();
  const sql = getSql();

  const existing = await getPortfolioItemById(id);
  if (!existing) return null;

  const nextSlug = input.slug ?? existing.slug;
  const nextTitle = input.title ?? existing.title;
  const nextSubtitle = input.subtitle ?? existing.subtitle;
  const nextCategory = input.category ?? existing.category;
  const nextStatus = input.status ?? existing.status;
  const nextCoverImage = input.coverImage ?? existing.coverImage;
  const nextCoverHeight = input.coverHeight ?? existing.coverHeight;
  const nextExternalUrl =
    input.externalUrl !== undefined ? input.externalUrl.trim() : existing.externalUrl ?? "";
  const nextHasCaseStudy = input.hasCaseStudy ?? existing.hasCaseStudy;
  const nextCaseStudy =
    input.caseStudy !== undefined ? input.caseStudy : existing.caseStudy;
  const nextSortOrder = input.sortOrder ?? existing.sortOrder;

  const rows = (await sql`
    UPDATE portfolio_items
    SET
      slug = ${nextSlug},
      title = ${nextTitle},
      subtitle = ${nextSubtitle},
      category = ${nextCategory},
      status = ${nextStatus},
      cover_image = ${nextCoverImage},
      cover_height = ${nextCoverHeight},
      external_url = ${nextExternalUrl},
      has_case_study = ${nextHasCaseStudy},
      case_study = ${nextCaseStudy ? JSON.stringify(nextCaseStudy) : null}::jsonb,
      sort_order = ${nextSortOrder},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING *;
  `) as PortfolioRow[];

  return rows.length > 0 ? mapRow(rows[0]) : null;
}

export async function deletePortfolioItem(id: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    DELETE FROM portfolio_items WHERE id = ${id} RETURNING id;
  `;
  return rows.length > 0;
}

export const PORTFOLIO_CACHE_TAG = "portfolio";

const cachedPortfolioItems = unstable_cache(
  async () => listPortfolioItems(),
  ["portfolio-items-all"],
  { tags: [PORTFOLIO_CACHE_TAG], revalidate: 60 }
);

export async function getCachedPortfolioItems(): Promise<PortfolioItem[]> {
  if (process.env.NODE_ENV !== "production") {
    return listPortfolioItems();
  }
  return cachedPortfolioItems();
}

export async function getCachedPortfolioItemBySlug(
  slug: string
): Promise<PortfolioItem | null> {
  if (process.env.NODE_ENV !== "production") {
    return getPortfolioItemBySlug(slug);
  }
  const fetcher = unstable_cache(
    async () => getPortfolioItemBySlug(slug),
    ["portfolio-item-slug", slug],
    { tags: [PORTFOLIO_CACHE_TAG], revalidate: 60 }
  );
  return fetcher();
}
