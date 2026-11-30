import { NextResponse } from "next/server";
import { isAuthenticated, isAuthConfigured } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { getConfiguredStorageProvider } from "@/lib/storage";

export async function GET() {
  const authenticated = await isAuthenticated();
  return NextResponse.json({
    authenticated,
    authConfigured: isAuthConfigured(),
    databaseConfigured: isDatabaseConfigured(),
    storageProvider: getConfiguredStorageProvider(),
  });
}
