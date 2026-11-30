import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAuthenticated } from "@/lib/auth";
import {
  createPortfolioItem,
  isDatabaseConfigured,
  listPortfolioItems,
  PORTFOLIO_CACHE_TAG,
} from "@/lib/db";
import type { ItemCategory, ItemStatus, PortfolioItemInput } from "@/lib/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") as ItemCategory | null;
  const status = searchParams.get("status") as ItemStatus | null;

  const items = await listPortfolioItems({
    category: category === "project" || category === "exploration" ? category : undefined,
    status: status === "published" || status === "in_progress" ? status : undefined,
  });

  return NextResponse.json({
    items,
    databaseConfigured: isDatabaseConfigured(),
  });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured. Add your Neon connection string to .env.local." },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const subtitle = typeof body?.subtitle === "string" ? body.subtitle.trim() : "";
    const rawSlug = typeof body?.slug === "string" && body.slug.trim() ? body.slug : title;
    const slug = slugify(rawSlug);
    const category: ItemCategory =
      body?.category === "exploration" ? "exploration" : "project";
    const status: ItemStatus =
      body?.status === "in_progress" ? "in_progress" : "published";
    const coverImage =
      typeof body?.coverImage === "string" ? body.coverImage.trim() : "";
    const coverHeight =
      typeof body?.coverHeight === "number" && body.coverHeight > 100
        ? Math.round(body.coverHeight)
        : category === "project"
        ? 496
        : 382;
    const externalUrl =
      typeof body?.externalUrl === "string" ? body.externalUrl.trim() : "";
    const hasCaseStudy = Boolean(body?.hasCaseStudy);
    const caseStudy = hasCaseStudy && body?.caseStudy ? body.caseStudy : null;
    const sortOrder =
      typeof body?.sortOrder === "number" && Number.isFinite(body.sortOrder)
        ? Math.round(body.sortOrder)
        : 0;

    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    if (!slug) {
      return NextResponse.json({ error: "A valid slug is required." }, { status: 400 });
    }
    if (!coverImage) {
      return NextResponse.json({ error: "Cover image is required." }, { status: 400 });
    }

    const input: PortfolioItemInput = {
      slug,
      title,
      subtitle,
      category,
      status,
      coverImage,
      coverHeight,
      externalUrl,
      hasCaseStudy,
      caseStudy,
      sortOrder,
    };

    const created = await createPortfolioItem(input);

    revalidateTag(PORTFOLIO_CACHE_TAG, { expire: 0 });
    revalidatePath("/", "page");
    revalidatePath(`/projects/${created.slug}`, "page");
    if (created.slug === "boba-ai") {
      revalidatePath("/boba-ai", "page");
    }

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create item.";
    const status = message.toLowerCase().includes("unique") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
