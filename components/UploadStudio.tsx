"use client";

import { useState } from "react";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import type {
  CaseStudySection,
  ItemCategory,
  ItemStatus,
  PortfolioItem,
  SectionImageSize,
} from "@/lib/types";

interface UploadStudioProps {
  initialAuthenticated: boolean;
  authConfigured: boolean;
  databaseConfigured: boolean;
  storageProvider: "neon-s3" | "vercel-blob" | "local";
  initialItems: PortfolioItem[];
}

type FilterKey = "all" | "project" | "exploration" | "in_progress";

interface SectionDraft {
  id: string;
  heading: string;
  paragraphsText: string;
  imageUrl: string;
  imageAlt: string;
  imageSize: SectionImageSize;
}

interface FormState {
  id: string | null;
  title: string;
  subtitle: string;
  slug: string;
  category: ItemCategory;
  status: ItemStatus;
  coverImage: string;
  coverHeight: number;
  externalUrl: string;
  sortOrder: number;
  hasCaseStudy: boolean;
  tagline: string;
  liveUrl: string;
  overviewText: string;
  sections: SectionDraft[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createEmptyForm(): FormState {
  return {
    id: null,
    title: "",
    subtitle: "",
    slug: "",
    category: "project",
    status: "published",
    coverImage: "",
    coverHeight: 496,
    externalUrl: "",
    sortOrder: 0,
    hasCaseStudy: false,
    tagline: "",
    liveUrl: "",
    overviewText: "",
    sections: [],
  };
}

function itemToForm(item: PortfolioItem): FormState {
  return {
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    slug: item.slug,
    category: item.category,
    status: item.status,
    coverImage: item.coverImage,
    coverHeight: item.coverHeight || 496,
    externalUrl: item.externalUrl || "",
    sortOrder: item.sortOrder || 0,
    hasCaseStudy: item.hasCaseStudy,
    tagline: item.caseStudy?.tagline || "",
    liveUrl: item.caseStudy?.liveUrl || "",
    overviewText: (item.caseStudy?.overviewParagraphs || []).join("\n\n"),
    sections: (item.caseStudy?.sections || []).map((s) => ({
      id: s.id || slugify(s.heading),
      heading: s.heading,
      paragraphsText: (s.paragraphs || []).join("\n\n"),
      imageUrl: s.imageUrl || "",
      imageAlt: s.imageAlt || "",
      imageSize: s.imageSize || "wide",
    })),
  };
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function UploadStudio({
  initialAuthenticated,
  authConfigured,
  databaseConfigured,
  storageProvider,
  initialItems,
}: UploadStudioProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [items, setItems] = useState<PortfolioItem[]>(initialItems);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormState>(createEmptyForm);
  const [slugTouched, setSlugTouched] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function refreshItems() {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid password.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await refreshItems();
    } catch {
      setAuthError("Could not sign in. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setItems([]);
    setEditing(false);
  }

  async function handleSeedToNeon() {
    setSeeding(true);
    setNotice(null);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "Seed failed." });
        return;
      }
      await refreshItems();
      setNotice({
        type: "success",
        text: `Synced to Neon: ${data.inserted} new item(s) added, existing items preserved.`,
      });
    } catch {
      setNotice({ type: "error", text: "Failed to sync existing items to Neon." });
    } finally {
      setSeeding(false);
    }
  }

  async function uploadImage(file: File, folder: string): Promise<string | null> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "error", text: data.error || "Image upload failed." });
      return null;
    }
    return data.url as string;
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTarget("cover");
    setNotice(null);
    try {
      const url = await uploadImage(file, "covers");
      if (url) {
        setForm((prev) => ({ ...prev, coverImage: url }));
      }
    } finally {
      setUploadingTarget(null);
      e.target.value = "";
    }
  }

  async function handleSectionImageUpload(
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTarget(`section-${index}`);
    setNotice(null);
    try {
      const url = await uploadImage(file, "case-studies");
      if (url) {
        setForm((prev) => {
          const next = [...prev.sections];
          next[index] = { ...next[index], imageUrl: url };
          return { ...prev, sections: next };
        });
      }
    } finally {
      setUploadingTarget(null);
      e.target.value = "";
    }
  }

  function startNewItem() {
    setForm(createEmptyForm());
    setSlugTouched(false);
    setEditing(true);
    setNotice(null);
  }

  function startEditItem(item: PortfolioItem) {
    setForm(itemToForm(item));
    setSlugTouched(true);
    setEditing(true);
    setNotice(null);
  }

  function addSection() {
    setForm((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: `section-${prev.sections.length + 1}`,
          heading: "",
          paragraphsText: "",
          imageUrl: "",
          imageAlt: "",
          imageSize: "wide",
        },
      ],
    }));
  }

  function updateSection(index: number, patch: Partial<SectionDraft>) {
    setForm((prev) => {
      const next = [...prev.sections];
      next[index] = { ...next[index], ...patch };
      if (patch.heading !== undefined) {
        next[index].id = slugify(patch.heading) || `section-${index + 1}`;
      }
      return { ...prev, sections: next };
    });
  }

  function removeSection(index: number) {
    setForm((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== index),
    }));
  }

  function moveSection(index: number, direction: -1 | 1) {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.sections.length) return prev;
      const next = [...prev.sections];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, sections: next };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    const sectionsPayload: CaseStudySection[] = form.sections
      .filter((s) => s.heading.trim() || s.paragraphsText.trim() || s.imageUrl.trim())
      .map((s, idx) => ({
        id: slugify(s.heading) || `section-${idx + 1}`,
        heading: s.heading.trim() || `Section ${idx + 1}`,
        paragraphs: splitParagraphs(s.paragraphsText),
        imageUrl: s.imageUrl.trim() || undefined,
        imageAlt: s.imageAlt.trim() || undefined,
        imageSize: s.imageSize,
      }));

    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      slug: slugify(form.slug || form.title),
      category: form.category,
      status: form.status,
      coverImage: form.coverImage.trim(),
      coverHeight: Number(form.coverHeight) || (form.category === "project" ? 496 : 382),
      externalUrl: form.externalUrl.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      hasCaseStudy: form.hasCaseStudy,
      caseStudy: form.hasCaseStudy
        ? {
            tagline: form.tagline.trim(),
            liveUrl: form.liveUrl.trim(),
            overviewParagraphs: splitParagraphs(form.overviewText),
            sections: sectionsPayload,
          }
        : null,
    };

    try {
      const isUpdate = Boolean(form.id && !form.id.startsWith("seed-"));
      const url = isUpdate ? `/api/projects/${form.id}` : "/api/projects";
      const method = isUpdate ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "Save failed." });
        return;
      }

      if (data.item) {
        setItems((prev) => {
          const next = isUpdate
            ? prev.map((it) => (it.id === data.item.id ? data.item : it))
            : [data.item, ...prev];
          return [...next].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        });
      }
      setEditing(false);
      setNotice({
        type: "success",
        text: isUpdate
          ? `Updated "${payload.title}".`
          : `Published "${payload.title}".`,
      });
    } catch {
      setNotice({ type: "error", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickToggleStatus(item: PortfolioItem) {
    if (item.id.startsWith("seed-")) {
      setNotice({
        type: "error",
        text: 'Click "Sync existing to Neon" first before editing seeded items.',
      });
      return;
    }

    const nextStatus: ItemStatus =
      item.status === "in_progress" ? "published" : "in_progress";
    const res = await fetch(`/api/projects/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id ? (data.item ?? { ...it, status: nextStatus }) : it
        )
      );
      setNotice({
        type: "success",
        text: `Moved "${item.title}" to ${
          nextStatus === "in_progress" ? "In Progress" : "Published"
        }.`,
      });
    } else {
      const data = await res.json().catch(() => ({}));
      setNotice({ type: "error", text: data.error || "Could not update status." });
    }
  }

  async function handleDelete(item: PortfolioItem) {
    if (item.id.startsWith("seed-")) {
      setNotice({
        type: "error",
        text: "Configure DATABASE_URL in .env.local to manage items in Neon.",
      });
      return;
    }
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;

    const res = await fetch(`/api/projects/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      setNotice({ type: "success", text: `Deleted "${item.title}".` });
    } else {
      const data = await res.json().catch(() => ({}));
      setNotice({ type: "error", text: data.error || "Delete failed." });
    }
  }

  // Lock screen
  if (!authenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background text-foreground">
        <div className="w-full max-w-[380px] flex flex-col gap-6 p-6 rounded-xl border border-border bg-accent/30">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs text-muted hover:text-primary transition-colors"
            >
              &larr; Back to portfolio
            </Link>
            <ThemeToggle />
          </div>

          <div className="flex flex-col gap-1.5">
            <h1 className="text-lg font-medium text-primary">Upload Studio</h1>
            <p className="text-sm text-muted">
              Protected route for managing projects, explorations, in-progress
              items, and case studies.
            </p>
          </div>

          {!authConfigured && (
            <div className="text-xs p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              Set <code className="font-mono">ADMIN_PASSWORD</code> in{" "}
              <code className="font-mono">.env.local</code> (see{" "}
              <code className="font-mono">.env.example</code>) to unlock this
              route.
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              autoFocus
              required
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-border bg-background text-primary placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {authError && (
              <p className="text-xs text-red-500">{authError}</p>
            )}
            <button
              type="submit"
              disabled={authLoading || !authConfigured}
              className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-primary text-background hover:opacity-90 transition-opacity disabled:opacity-40 cursor-pointer"
            >
              {authLoading ? "Unlocking..." : "Unlock Studio"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredItems = items.filter((item) => {
    if (filter === "all") return true;
    if (filter === "in_progress") return item.status === "in_progress";
    return item.category === filter;
  });

  const storageLabel =
    storageProvider === "neon-s3"
      ? "Neon Storage"
      : storageProvider === "vercel-blob"
      ? "Vercel Blob"
      : "Local dev";

  return (
    <div className="min-h-screen flex flex-col items-center bg-background text-foreground">
      <main className="w-full max-w-[760px] px-4 py-10 flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="text-xs text-muted hover:text-primary transition-colors"
              >
                &larr; Portfolio
              </Link>
              <span className="text-xs text-muted">/</span>
              <span className="text-xs text-primary">Upload Studio</span>
            </div>
            <h1 className="text-xl font-medium text-primary">
              Projects &amp; Explorations
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[11px] px-2 py-1 rounded-md border ${
                databaseConfigured
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              {databaseConfigured ? "Neon Connected" : "Neon Not Set"}
            </span>
            <span className="text-[11px] px-2 py-1 rounded-md border border-border text-muted">
              Storage: {storageLabel}
            </span>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs px-2.5 py-1.5 rounded-md border border-border text-muted hover:text-primary transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Notice banner */}
        {notice && (
          <div
            className={`text-sm px-4 py-3 rounded-lg border ${
              notice.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
            }`}
          >
            {notice.text}
          </div>
        )}

        {!databaseConfigured && (
          <div className="text-xs px-4 py-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
            <strong>DATABASE_URL</strong> is not set yet. You are viewing the
            built-in seed items. Copy <code className="font-mono">.env.example</code>{" "}
            to <code className="font-mono">.env.local</code>, add your Neon
            connection string, and click <strong>Sync existing to Neon</strong>.
          </div>
        )}

        {/* Toolbar */}
        {!editing && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {(
                [
                  ["all", `All (${items.length})`],
                  [
                    "project",
                    `Projects (${
                      items.filter((i) => i.category === "project").length
                    })`,
                  ],
                  [
                    "exploration",
                    `Explorations (${
                      items.filter((i) => i.category === "exploration").length
                    })`,
                  ],
                  [
                    "in_progress",
                    `In progress (${
                      items.filter((i) => i.status === "in_progress").length
                    })`,
                  ],
                ] as [FilterKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
                    filter === key
                      ? "border-primary bg-primary text-background"
                      : "border-border text-muted hover:text-primary"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSeedToNeon}
                disabled={seeding || !databaseConfigured}
                className="text-xs px-3 py-2 rounded-lg border border-border text-muted hover:text-primary transition-colors disabled:opacity-40 cursor-pointer"
                title="Pushes Boba AI and all existing projects/explorations into Neon without deleting anything"
              >
                {seeding ? "Syncing..." : "Sync existing to Neon"}
              </button>
              <button
                type="button"
                onClick={startNewItem}
                className="text-xs font-medium px-3.5 py-2 rounded-lg bg-primary text-background hover:opacity-90 transition-opacity cursor-pointer"
              >
                + New upload
              </button>
            </div>
          </div>
        )}

        {/* Editor Form */}
        {editing ? (
          <form
            onSubmit={handleSave}
            className="flex flex-col gap-6 p-5 rounded-xl border border-border bg-accent/20"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium text-primary">
                {form.id ? `Edit: ${form.title || "Item"}` : "Upload New Item"}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-xs text-muted hover:text-primary cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {/* Basic Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Title *
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: slugTouched ? prev.slug : slugify(nextTitle),
                    }));
                  }}
                  placeholder="e.g. Boba AI"
                  className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Subtitle
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="e.g. Fully Automated workflow"
                  className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Slug (URL path) *
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="e.g. boba-ai"
                  className="px-3 py-2 text-sm font-mono rounded-lg border border-border bg-background text-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Category
                  <select
                    value={form.category}
                    onChange={(e) => {
                      const cat = e.target.value as ItemCategory;
                      setForm((prev) => ({
                        ...prev,
                        category: cat,
                        coverHeight:
                          prev.coverHeight === 496 && cat === "exploration"
                            ? 382
                            : prev.coverHeight === 382 && cat === "project"
                            ? 496
                            : prev.coverHeight,
                      }));
                    }}
                    className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                  >
                    <option value="project">Project</option>
                    <option value="exploration">Exploration</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-xs text-muted">
                  Status
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as ItemStatus,
                      }))
                    }
                    className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                  >
                    <option value="published">Published</option>
                    <option value="in_progress">In progress</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Desktop Cover Height (px)
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={180}
                    max={800}
                    value={form.coverHeight}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        coverHeight: Number(e.target.value),
                      }))
                    }
                    className="w-28 px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                  />
                  <div className="flex items-center gap-1 flex-wrap">
                    {[496, 424, 382, 319].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, coverHeight: preset }))
                        }
                        className={`text-[11px] px-2 py-1 rounded border cursor-pointer ${
                          form.coverHeight === preset
                            ? "border-primary text-primary"
                            : "border-border text-muted"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </label>

              <label className="flex flex-col gap-1.5 text-xs text-muted">
                Sort Order (lower shows first)
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      sortOrder: Number(e.target.value),
                    }))
                  }
                  className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs text-muted sm:col-span-2">
                View Link (optional — shows &ldquo;View ↗&rdquo; on published cards without a case study)
                <input
                  type="url"
                  value={form.externalUrl}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      externalUrl: e.target.value,
                    }))
                  }
                  placeholder="https://..."
                  className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
            </div>

            {/* Cover Image */}
            <div className="flex flex-col gap-2">
              <span className="text-xs text-muted">Cover Image *</span>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <label className="text-xs px-3 py-2 rounded-lg border border-border hover:border-primary text-primary cursor-pointer transition-colors flex-shrink-0">
                  {uploadingTarget === "cover"
                    ? "Uploading..."
                    : "Upload image"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    disabled={uploadingTarget !== null}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  required
                  value={form.coverImage}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, coverImage: e.target.value }))
                  }
                  placeholder="Or paste image URL (e.g. /assets/PR-1.png or https://...)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              {form.coverImage && (
                <div className="mt-2 relative w-full max-w-[320px] h-[180px] rounded-lg overflow-hidden border border-border bg-background">
                  <img
                    src={form.coverImage}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            {/* Case Study Toggle */}
            <div className="border-t border-border pt-5 flex flex-col gap-5">
              <label className="flex items-center gap-2.5 cursor-pointer w-max">
                <input
                  type="checkbox"
                  checked={form.hasCaseStudy}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      hasCaseStudy: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-primary"
                />
                <span className="text-sm font-medium text-primary">
                  Include full Case Study page
                </span>
              </label>

              {form.hasCaseStudy && (
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5 text-xs text-muted">
                      Case Study Tagline
                      <input
                        type="text"
                        value={form.tagline}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            tagline: e.target.value,
                          }))
                        }
                        placeholder="e.g. Simple workflows. Powerful automation"
                        className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs text-muted">
                      Live Site URL (optional)
                      <input
                        type="url"
                        value={form.liveUrl}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            liveUrl: e.target.value,
                          }))
                        }
                        placeholder="https://..."
                        className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    Overview Paragraphs (separate paragraphs with a blank line;
                    wrap key text in **double asterisks** to highlight)
                    <textarea
                      rows={5}
                      value={form.overviewText}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          overviewText: e.target.value,
                        }))
                      }
                      placeholder="Write the case study intro..."
                      className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none leading-relaxed"
                    />
                  </label>

                  {/* Sections Builder */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-primary">
                        Case Study Sections ({form.sections.length})
                      </span>
                      <button
                        type="button"
                        onClick={addSection}
                        className="text-xs px-3 py-1.5 rounded-lg border border-border hover:border-primary text-primary cursor-pointer"
                      >
                        + Add section
                      </button>
                    </div>

                    {form.sections.map((section, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col gap-3 p-4 rounded-lg border border-border bg-background"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted">
                            Section {idx + 1}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => moveSection(idx, -1)}
                              disabled={idx === 0}
                              className="text-xs px-2 py-0.5 rounded border border-border text-muted hover:text-primary disabled:opacity-30 cursor-pointer"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, 1)}
                              disabled={idx === form.sections.length - 1}
                              className="text-xs px-2 py-0.5 rounded border border-border text-muted hover:text-primary disabled:opacity-30 cursor-pointer"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSection(idx)}
                              className="text-xs px-2 py-0.5 rounded border border-red-500/30 text-red-500 hover:bg-red-500/10 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={section.heading}
                            onChange={(e) =>
                              updateSection(idx, { heading: e.target.value })
                            }
                            placeholder="Section heading (e.g. Onboarding)"
                            className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                          />
                          <select
                            value={section.imageSize}
                            onChange={(e) =>
                              updateSection(idx, {
                                imageSize: e.target.value as SectionImageSize,
                              })
                            }
                            className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                          >
                            <option value="wide">Wide screen (690px)</option>
                            <option value="compact">
                              Compact centered screen (554px)
                            </option>
                          </select>
                        </div>

                        <textarea
                          rows={3}
                          value={section.paragraphsText}
                          onChange={(e) =>
                            updateSection(idx, {
                              paragraphsText: e.target.value,
                            })
                          }
                          placeholder="Section paragraphs (blank line between paragraphs)"
                          className="px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none leading-relaxed"
                        />

                        <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                          <label className="text-xs px-3 py-2 rounded-lg border border-border hover:border-primary text-primary cursor-pointer flex-shrink-0">
                            {uploadingTarget === `section-${idx}`
                              ? "Uploading..."
                              : "Upload screen"}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSectionImageUpload(idx, e)}
                              disabled={uploadingTarget !== null}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            value={section.imageUrl}
                            onChange={(e) =>
                              updateSection(idx, { imageUrl: e.target.value })
                            }
                            placeholder="Optional screen image URL"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background text-primary focus:outline-none"
                          />
                        </div>

                        {section.imageUrl && (
                          <img
                            src={section.imageUrl}
                            alt={section.heading || "Section preview"}
                            className="w-full max-w-[260px] h-[140px] object-cover rounded-md border border-border"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-sm px-4 py-2 rounded-lg border border-border text-muted hover:text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingTarget !== null}
                className="text-sm font-medium px-5 py-2 rounded-lg bg-primary text-background hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {saving
                  ? "Saving..."
                  : form.id
                  ? "Save changes"
                  : "Create item"}
              </button>
            </div>
          </form>
        ) : (
          /* Items List */
          <div className="flex flex-col gap-3">
            {filteredItems.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted border border-border rounded-xl">
                No items match this filter yet.
              </div>
            ) : (
              filteredItems.map((item) => {
                const caseStudyHref = item.hasCaseStudy
                  ? item.slug === "boba-ai"
                    ? "/boba-ai"
                    : `/projects/${item.slug}`
                  : null;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-3.5 rounded-xl border border-border bg-accent/20"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        className="w-16 h-12 rounded-md object-cover border border-border flex-shrink-0"
                      />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-primary truncate">
                            {item.title}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full border border-border text-muted">
                            {item.category === "exploration"
                              ? "Exploration"
                              : "Project"}
                          </span>
                          {item.status === "in_progress" && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full border border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                              In Progress
                            </span>
                          )}
                          {item.hasCaseStudy && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full border border-border text-primary">
                              Case study
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-muted truncate">
                          {item.subtitle || "No subtitle"} &middot; /{item.slug}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleQuickToggleStatus(item)}
                        className="text-xs px-2.5 py-1.5 rounded-md border border-border text-muted hover:text-primary cursor-pointer"
                      >
                        {item.status === "in_progress"
                          ? "Mark published"
                          : "Mark in progress"}
                      </button>
                      {caseStudyHref ? (
                        <Link
                          href={caseStudyHref}
                          target="_blank"
                          className="text-xs px-2.5 py-1.5 rounded-md border border-border text-muted hover:text-primary"
                        >
                          View
                        </Link>
                      ) : item.externalUrl ? (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs px-2.5 py-1.5 rounded-md border border-border text-muted hover:text-primary"
                        >
                          View
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => startEditItem(item)}
                        className="text-xs px-2.5 py-1.5 rounded-md border border-border text-primary hover:bg-accent cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="text-xs px-2.5 py-1.5 rounded-md border border-red-500/30 text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}
