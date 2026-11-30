import crypto from "crypto";
import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { put } from "@vercel/blob";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export interface UploadResult {
  url: string;
  provider: "neon-s3" | "vercel-blob" | "local";
}

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

function sanitizeFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase() || ".png";
  const base = path
    .basename(originalName, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = crypto.randomBytes(4).toString("hex");
  return `${base || "asset"}-${suffix}${ext}`;
}

export function isNeonS3Configured(): boolean {
  const accessKeyId =
    process.env.AWS_ACCESS_KEY_ID || process.env.STORAGE_ACCESS_KEY_ID;
  const secretAccessKey =
    process.env.AWS_SECRET_ACCESS_KEY || process.env.STORAGE_SECRET_ACCESS_KEY;
  return Boolean(accessKeyId && secretAccessKey);
}

export function getS3BucketName(): string {
  return process.env.AWS_S3_BUCKET || process.env.STORAGE_BUCKET || "assets";
}

export function createNeonS3Client(): S3Client {
  const endpoint =
    process.env.AWS_ENDPOINT_URL_S3 || process.env.STORAGE_ENDPOINT;
  const region =
    process.env.AWS_REGION || process.env.STORAGE_REGION || "us-east-2";
  const accessKeyId =
    process.env.AWS_ACCESS_KEY_ID || process.env.STORAGE_ACCESS_KEY_ID;
  const secretAccessKey =
    process.env.AWS_SECRET_ACCESS_KEY || process.env.STORAGE_SECRET_ACCESS_KEY;

  return new S3Client({
    region,
    endpoint: endpoint || undefined,
    forcePathStyle: true,
    credentials:
      accessKeyId && secretAccessKey
        ? { accessKeyId, secretAccessKey }
        : undefined,
  });
}

export function getConfiguredStorageProvider():
  | "neon-s3"
  | "vercel-blob"
  | "local" {
  if (isNeonS3Configured()) {
    return "neon-s3";
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return "vercel-blob";
  }
  return "local";
}

export async function getNeonS3Object(key: string) {
  const client = createNeonS3Client();
  const bucket = getS3BucketName();
  return client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export async function uploadImageFile(
  file: File,
  folder = "uploads"
): Promise<UploadResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      `Unsupported file type "${file.type}". Allowed: PNG, JPG, WebP, GIF, AVIF, SVG.`
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("File is too large. Maximum size is 10MB.");
  }

  const filename = sanitizeFilename(file.name);
  const key = `${folder}/${filename}`;
  const provider = getConfiguredStorageProvider();

  if (provider === "neon-s3") {
    const client = createNeonS3Client();
    const bucket = getS3BucketName();
    const buffer = Buffer.from(await file.arrayBuffer());

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    const publicBaseUrl = process.env.STORAGE_PUBLIC_URL?.trim();
    const url = publicBaseUrl
      ? `${publicBaseUrl.replace(/\/+$/, "")}/${key}`
      : `/api/assets/${key}`;

    return { url, provider: "neon-s3" };
  }

  if (provider === "vercel-blob") {
    const blob = await put(key, file, {
      access: "public",
      contentType: file.type,
    });
    return { url: blob.url, provider: "vercel-blob" };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Cloud storage is not configured. Set AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_REGION in your environment."
    );
  }

  // Local dev fallback: save inside public/uploads/
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  return {
    url: `/uploads/${folder}/${filename}`,
    provider: "local",
  };
}
