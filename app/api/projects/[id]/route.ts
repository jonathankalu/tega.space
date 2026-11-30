import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAuthenticated } from "@/lib/auth";
import {
  deletePortfolioItem,
  getPortfolioItemById,
  getPortfolioItemBySlug,
  isDatabaseConfigured,
  PORTFOLIO_CACHE_TAG,
  updatePortfolioItem,
} from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const item =
    (isDatabaseConfigured() ? await getPortfolioItemById(id).catch(() => null) : null) ??
    (await getPortfolioItemBySlug(id));

  if (!item) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  return NextResponse.json({ item });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 500 }
    );
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const updated = await updatePortfolioItem(id, {
      slug: typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : undefined,
      title: typeof body?.title === "string" ? body.title.trim() : undefined,
      subtitle: typeof body?.subtitle === "string" ? body.subtitle.trim() : undefined,
      category:
        body?.category === "project" || body?.category === "exploration"
          ? body.category
          : undefined,
      status:
        body?.status === "published" || body?.status === "in_progress"
          ? body.status
          : undefined,
      coverImage: typeof body?.coverImage === "string" ? body.coverImage.trim() : undefined,
      coverHeight:
        typeof body?.coverHeight === "number" && body.coverHeight > 100
          ? Math.round(body.coverHeight)
          : undefined,
      externalUrl:
        typeof body?.externalUrl === "string"
          ? body.externalUrl.trim()
          : undefined,
      hasCaseStudy:
        typeof body?.hasCaseStudy === "boolean" ? body.hasCaseStudy : undefined,
      caseStudy: body?.caseStudy !== undefined ? body.caseStudy : undefined,
      sortOrder:
        typeof body?.sortOrder === "number" && Number.isFinite(body.sortOrder)
          ? Math.round(body.sortOrder)
          : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    revalidateTag(PORTFOLIO_CACHE_TAG, { expire: 0 });
    revalidatePath("/", "page");
    revalidatePath(`/projects/${updated.slug}`, "page");
    if (updated.slug === "boba-ai") {
      revalidatePath("/boba-ai", "page");
    }

    return NextResponse.json({ item: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update item.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 500 }
    );
  }

  const { id } = await context.params;
  const deleted = await deletePortfolioItem(id);

  if (!deleted) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  revalidateTag(PORTFOLIO_CACHE_TAG, { expire: 0 });
  revalidatePath("/", "page");
  return NextResponse.json({ ok: true });
}
