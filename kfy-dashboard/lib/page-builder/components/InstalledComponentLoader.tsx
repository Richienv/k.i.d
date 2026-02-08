"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import type React from "react"

/**
 * Cache of already-resolved dynamic components so we don't re-create
 * the dynamic() wrapper on every render.
 */
const dynamicCache: Record<string, React.ComponentType<any>> = {}

/**
 * Installed component metadata fetched from the API.
 */
interface InstalledMeta {
  id: string
  slug: string
  filePath: string | null
  exportName: string | null
  name: string
}

let installedMetaCache: InstalledMeta[] | null = null
let fetchPromise: Promise<InstalledMeta[]> | null = null

async function fetchInstalledMeta(): Promise<InstalledMeta[]> {
  if (installedMetaCache) return installedMetaCache
  if (fetchPromise) return fetchPromise
  fetchPromise = fetch("/api/builder/install-component")
    .then((r) => r.json())
    .then((d) => {
      installedMetaCache = d.installed || []
      return installedMetaCache!
    })
    .catch(() => {
      installedMetaCache = []
      return []
    })
  return fetchPromise
}

/**
 * Resolve a dynamic component for an installed 21st.dev component.
 * Returns null if the component isn't installed or has no file.
 */
export function getInstalledComponent(componentId: string): React.ComponentType<any> | null {
  if (dynamicCache[componentId]) return dynamicCache[componentId]
  // Can't resolve synchronously on first call — return null, the hook version handles async
  return null
}

/**
 * React hook that resolves an installed component by its ID.
 * Returns { Component, loading, error }.
 */
export function useInstalledComponent(componentId: string) {
  const [Component, setComponent] = useState<React.ComponentType<any> | null>(
    () => (componentId ? dynamicCache[componentId] : null) || null
  )
  const [loading, setLoading] = useState(!!componentId && !dynamicCache[componentId])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Skip for empty componentId (non-installed components)
    if (!componentId) {
      setLoading(false)
      return
    }

    if (dynamicCache[componentId]) {
      setComponent(() => dynamicCache[componentId])
      setLoading(false)
      return
    }

    let cancelled = false

    fetchInstalledMeta().then((metas) => {
      if (cancelled) return
      const meta = metas.find((m) => m.id === componentId)
      if (!meta || !meta.filePath || !meta.exportName) {
        setError("Component not found or not installed correctly")
        setLoading(false)
        return
      }

      // Create a dynamic import for the wrapper file
      const slug = meta.slug
      const DynComponent = dynamic(
        () =>
          import(`@/lib/page-builder/components/installed/${slug}`).then(
            (mod) => mod.InstalledWrapper || mod[meta.exportName!] || mod.default
          ),
        {
          loading: () => (
            <div className="flex items-center justify-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
              <div className="text-center">
                <div className="animate-spin w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-2" />
                <p className="text-xs text-gray-500">Loading {meta.name}...</p>
              </div>
            </div>
          ),
          ssr: false,
        }
      )

      dynamicCache[componentId] = DynComponent
      if (!cancelled) {
        setComponent(() => DynComponent)
        setLoading(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [componentId])

  return { Component, loading, error }
}

/**
 * Fallback UI shown when an installed component can't be loaded.
 */
export function InstalledFallback({ name, error }: { name?: string; error?: string }) {
  return (
    <section className="border border-dashed border-amber-300 bg-amber-50/50 px-6 py-12 text-center">
      <p className="text-sm font-medium text-amber-700">{name || "Installed Component"}</p>
      {error ? (
        <p className="mt-1 text-xs text-amber-500">{error}</p>
      ) : (
        <p className="mt-1 text-xs text-amber-500">
          Component file not found. Run the install command in your terminal first.
        </p>
      )}
      <span className="mt-3 inline-block rounded bg-amber-100 px-2 py-0.5 text-[9px] font-medium text-amber-600">
        21st.dev · Installed
      </span>
    </section>
  )
}
