"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Plus,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Globe,
  FileText,
  Eye,
  Pencil,
  Trash2,
  X,
  Power,
} from "lucide-react"

interface LandingPage {
  subdomain: string
  headline: string
  description: string
  status: string
}

export function LandingPagesClient({
  initialPages,
  clientId,
  appUrl,
}: {
  initialPages: LandingPage[]
  clientId: string
  appUrl: string
}) {
  const router = useRouter()
  const [pages, setPages] = useState<LandingPage[]>(initialPages)
  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Create form state
  const [subdomain, setSubdomain] = useState("")
  const [headline, setHeadline] = useState("")
  const [description, setDescription] = useState("")

  // Edit state
  const [editing, setEditing] = useState<string | null>(null)
  const [editHeadline, setEditHeadline] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [saving, setSaving] = useState(false)

  // Delete state
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Toggling status
  const [toggling, setToggling] = useState<string | null>(null)

  // ── Create ──────────────────────────────────────────────────────────
  async function handleCreate() {
    if (!subdomain.trim() || !headline.trim()) {
      setError("Subdomain and headline are required")
      return
    }
    setCreating(true)
    setError(null)

    try {
      const res = await fetch("/api/landing-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subdomain: subdomain.trim(),
          headline: headline.trim(),
          description: description.trim(),
        }),
      })

      if (!res.ok) {
        const json = await res.json()
        setError(json.error || "Failed to create")
        return
      }

      const json = await res.json()
      setPages((prev) => [
        {
          subdomain: json.data.subdomain,
          headline: json.data.headline,
          description: json.data.description,
          status: "live",
        },
        ...prev,
      ])

      setSubdomain("")
      setHeadline("")
      setDescription("")
      setShowCreate(false)
      router.refresh()
    } catch {
      setError("Something went wrong")
    } finally {
      setCreating(false)
    }
  }

  // ── Edit ────────────────────────────────────────────────────────────
  function startEdit(page: LandingPage) {
    setEditing(page.subdomain)
    setEditHeadline(page.headline)
    setEditDescription(page.description)
  }

  async function handleSave(sub: string) {
    if (!editHeadline.trim()) return
    setSaving(true)
    try {
      const res = await fetch(`/api/landing-pages/${sub}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: editHeadline.trim(),
          description: editDescription.trim(),
        }),
      })
      if (res.ok) {
        setPages((prev) =>
          prev.map((p) =>
            p.subdomain === sub
              ? { ...p, headline: editHeadline.trim(), description: editDescription.trim() }
              : p
          )
        )
        setEditing(null)
        router.refresh()
      }
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  // ── Delete ──────────────────────────────────────────────────────────
  async function handleDelete(sub: string) {
    setDeleting(true)
    try {
      const res = await fetch(`/api/landing-pages/${sub}`, { method: "DELETE" })
      if (res.ok) {
        setPages((prev) => prev.filter((p) => p.subdomain !== sub))
        setConfirmDelete(null)
        router.refresh()
      }
    } catch {
      // silent
    } finally {
      setDeleting(false)
    }
  }

  // ── Toggle Status ───────────────────────────────────────────────────
  async function toggleStatus(page: LandingPage) {
    const newStatus = page.status === "live" ? "draft" : "live"
    setToggling(page.subdomain)
    try {
      const res = await fetch(`/api/landing-pages/${page.subdomain}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        setPages((prev) =>
          prev.map((p) =>
            p.subdomain === page.subdomain ? { ...p, status: newStatus } : p
          )
        )
        router.refresh()
      }
    } catch {
      // silent
    } finally {
      setToggling(null)
    }
  }

  function copyUrl(sub: string) {
    const url = `${appUrl}/lp/${sub}`
    navigator.clipboard.writeText(url)
    setCopied(sub)
    setTimeout(() => setCopied(null), 2000)
  }

  const slugPreview = subdomain
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")

  const darkInput =
    "w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/20"

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-serif text-4xl font-bold tracking-tight">
            Landing Pages.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and manage landing pages for your clients.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
        >
          <Plus className="h-3.5 w-3.5" />
          New Page
        </button>
      </div>

      {/* ── Create Form ────────────────────────────────────────────────── */}
      {showCreate && (
        <div className="overflow-hidden rounded-xl bg-[#1A1A1A] p-6 text-[#F5F5F0]">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#F5F5F0]/40">
            Create Landing Page
          </p>
          <h3 className="mt-2 font-serif text-xl font-semibold">
            Launch a new page in seconds.
          </h3>

          <div className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/60">
                  Subdomain / Slug
                </label>
                <input
                  value={subdomain}
                  onChange={(e) => setSubdomain(e.target.value)}
                  placeholder="my-offer"
                  className={darkInput}
                />
                {slugPreview && (
                  <p className="mt-1 text-[10px] text-white/30">
                    {appUrl}/lp/{slugPreview}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/60">
                  Headline
                </label>
                <input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Scale Your Business to 6 Figures"
                  className={darkInput}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/60">
                Description (shown as tagline)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Your journey starts here..."
                rows={2}
                className={`${darkInput} resize-none`}
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex items-center gap-3">
              <button
                onClick={handleCreate}
                disabled={creating}
                className="flex items-center gap-2 rounded-full bg-[#F5F5F0] px-5 py-2 text-sm font-medium text-[#1A1A1A] transition-colors hover:bg-[#E5E2DB] disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                {creating ? "Creating..." : "Create Page"}
              </button>
              <button
                onClick={() => {
                  setShowCreate(false)
                  setError(null)
                }}
                className="text-xs text-white/40 transition-colors hover:text-white/60"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Pages List ─────────────────────────────────────────────────── */}
      {pages.length === 0 ? (
        <div className="rounded-lg border border-border/60 bg-card py-16 text-center">
          <FileText className="mx-auto h-10 w-10 text-muted-foreground/30" strokeWidth={1.5} />
          <h3 className="mt-4 font-serif text-lg font-semibold">No landing pages yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Click &ldquo;New Page&rdquo; to create your first landing page.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {pages.map((page) => {
            const isEditing = editing === page.subdomain
            const isDeleting = confirmDelete === page.subdomain

            return (
              <div
                key={page.subdomain}
                className="group relative rounded-lg border border-border/60 bg-card p-5 transition-colors hover:border-border"
              >
                {/* ── Delete Confirmation Overlay ─────────────────────── */}
                {isDeleting && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg bg-background/95 backdrop-blur-sm">
                    <Trash2 className="h-5 w-5 text-red-500" />
                    <p className="mt-2 text-sm font-medium">Delete /{page.subdomain}?</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">This cannot be undone.</p>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        onClick={() => handleDelete(page.subdomain)}
                        disabled={deleting}
                        className="flex items-center gap-1.5 rounded-full bg-red-500 px-4 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-red-600 disabled:opacity-50"
                      >
                        {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                        {deleting ? "Deleting..." : "Delete"}
                      </button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="rounded-full border border-border/60 px-4 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* ── Edit Mode ──────────────────────────────────────── */}
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          /{page.subdomain}
                        </span>
                      </div>
                      <button
                        onClick={() => setEditing(null)}
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Headline
                      </label>
                      <input
                        value={editHeadline}
                        onChange={(e) => setEditHeadline(e.target.value)}
                        className="w-full rounded-md border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-foreground/30"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Description
                      </label>
                      <textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        rows={2}
                        className="w-full resize-none rounded-md border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-foreground/30"
                      />
                    </div>
                    <button
                      onClick={() => handleSave(page.subdomain)}
                      disabled={saving}
                      className="flex items-center gap-1.5 rounded-full bg-foreground px-4 py-1.5 text-[11px] font-medium text-background transition-colors hover:bg-foreground/90 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* ── Display Mode ───────────────────────────────── */}
                    <div className="flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Globe className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                            /{page.subdomain}
                          </span>
                        </div>
                        <h3 className="mt-2 truncate font-serif text-lg font-semibold">
                          {page.headline}
                        </h3>
                        {page.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {page.description}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => toggleStatus(page)}
                        disabled={toggling === page.subdomain}
                        className={`ml-3 inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider transition-colors ${
                          page.status === "live"
                            ? "border border-emerald-500/20 text-emerald-600 hover:bg-emerald-50"
                            : "border border-border/60 text-muted-foreground hover:bg-secondary"
                        }`}
                        title={page.status === "live" ? "Click to set draft" : "Click to go live"}
                      >
                        {toggling === page.subdomain ? (
                          <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        ) : (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              page.status === "live" ? "bg-emerald-500" : "bg-muted-foreground/30"
                            }`}
                          />
                        )}
                        {page.status}
                      </button>
                    </div>

                    {/* URL display */}
                    <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5">
                      <span className="flex-1 truncate text-[11px] tabular-nums text-muted-foreground">
                        {appUrl}/lp/{page.subdomain}
                      </span>
                      <button
                        onClick={() => copyUrl(page.subdomain)}
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {copied === page.subdomain ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>

                    {/* Actions row */}
                    <div className="mt-3 flex items-center gap-1.5">
                      <a
                        href={`/lp/${page.subdomain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                      >
                        <Eye className="h-3 w-3" />
                        Preview
                      </a>
                      <a
                        href={`${appUrl}/lp/${page.subdomain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open
                      </a>
                      <button
                        onClick={() => startEdit(page)}
                        className="flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        onClick={() => setConfirmDelete(page.subdomain)}
                        className="flex items-center gap-1.5 rounded-full border border-red-200/60 px-3 py-1.5 text-[11px] font-medium text-red-500/70 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
