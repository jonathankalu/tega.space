import type { Metadata } from "next";
import { isAuthenticated, isAuthConfigured } from "@/lib/auth";
import { isDatabaseConfigured, listPortfolioItems } from "@/lib/db";
import { getConfiguredStorageProvider } from "@/lib/storage";
import { UploadStudio } from "@/components/UploadStudio";

export const metadata: Metadata = {
  title: "Upload Studio",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const authenticated = await isAuthenticated();
  const authConfigured = isAuthConfigured();
  const databaseConfigured = isDatabaseConfigured();
  const storageProvider = getConfiguredStorageProvider();
  const initialItems = authenticated ? await listPortfolioItems() : [];

  return (
    <UploadStudio
      initialAuthenticated={authenticated}
      authConfigured={authConfigured}
      databaseConfigured={databaseConfigured}
      storageProvider={storageProvider}
      initialItems={initialItems}
    />
  );
}
