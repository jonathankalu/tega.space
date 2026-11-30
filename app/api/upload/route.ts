import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { uploadImageFile } from "@/lib/storage";

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = formData.get("folder");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const safeFolder =
      typeof folder === "string" && /^[a-z0-9-_]+$/i.test(folder)
        ? folder
        : "portfolio";

    const result = await uploadImageFile(file, safeFolder);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
