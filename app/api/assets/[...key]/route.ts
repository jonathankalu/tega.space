import { NextResponse } from "next/server";
import { getNeonS3Object, isNeonS3Configured } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  if (!isNeonS3Configured()) {
    return NextResponse.json(
      { error: "Storage is not configured." },
      { status: 500 }
    );
  }

  const { key: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ error: "Missing asset key." }, { status: 400 });
  }

  // Prevent path traversal
  if (segments.some((s) => s === ".." || s === "." || s.includes("\\"))) {
    return NextResponse.json({ error: "Invalid asset key." }, { status: 400 });
  }

  const objectKey = segments.join("/");

  try {
    const obj = await getNeonS3Object(objectKey);
    if (!obj.Body) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    const bytes = await obj.Body.transformToByteArray();

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": obj.ContentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        ...(obj.ContentLength
          ? { "Content-Length": String(obj.ContentLength) }
          : {}),
      },
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "NoSuchKey" || name === "NotFound") {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }
    console.error(`Failed to read asset "${objectKey}" from Neon Storage:`, err);
    return NextResponse.json(
      { error: "Failed to load asset." },
      { status: 500 }
    );
  }
}
