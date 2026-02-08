"use client"

import { useEditorStore } from "@/lib/page-builder/editor-store"
import {
  Monitor,
  Tablet,
  Smartphone,
  Undo2,
  Redo2,
  Eye,
  Pencil,
  Download,
  RotateCcw,
} from "lucide-react"
import type { DeviceType } from "@/lib/page-builder/types"
import Link from "next/link"

const devices: { id: DeviceType; icon: any; label: string }[] = [
  { id: "desktop", icon: Monitor, label: "Desktop" },
  { id: "tablet", icon: Tablet, label: "Tablet" },
  { id: "mobile", icon: Smartphone, label: "Mobile" },
]

export function EditorToolbar() {
  const viewport = useEditorStore((s) => s.viewport)
  const mode = useEditorStore((s) => s.mode)
  const historyIndex = useEditorStore((s) => s.historyIndex)
  const history = useEditorStore((s) => s.history)
  const pageData = useEditorStore((s) => s.pageData)
  const setViewport = useEditorStore((s) => s.setViewport)
  const setMode = useEditorStore((s) => s.setMode)
  const undo = useEditorStore((s) => s.undo)
  const redo = useEditorStore((s) => s.redo)
  const exportToJSON = useEditorStore((s) => s.exportToJSON)
  const resetPage = useEditorStore((s) => s.resetPage)

  const canUndo = historyIndex >= 0
  const canRedo = historyIndex < history.length - 1

  function handleExport() {
    const json = exportToJSON()
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${pageData.slug || "page"}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex h-12 items-center justify-between border-b border-white/5 bg-[#0f0f1a] px-4">
      {/* Left: Back + Page name */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="text-xs font-medium text-gray-500 transition-colors hover:text-gray-300"
        >
          ← Dashboard
        </Link>
        <div className="h-4 w-px bg-white/10" />
        <span className="text-sm font-medium text-gray-200">
          {pageData.name}
        </span>
        <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-gray-500">
          {pageData.root.children.length} sections
        </span>
      </div>

      {/* Center: Device toggle */}
      <div className="flex items-center gap-1 rounded-lg bg-white/[0.03] p-1">
        {devices.map((d) => {
          const Icon = d.icon
          const isActive = viewport.device === d.id
          return (
            <button
              key={d.id}
              onClick={() => setViewport(d.id)}
              className={`rounded-md p-1.5 transition-colors ${
                isActive
                  ? "bg-indigo-500/20 text-indigo-400"
                  : "text-gray-500 hover:text-gray-300"
              }`}
              title={d.label}
            >
              <Icon className="h-4 w-4" />
            </button>
          )
        })}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Undo / Redo */}
        <button
          onClick={undo}
          disabled={!canUndo}
          className="rounded p-1.5 text-gray-500 transition-colors hover:text-gray-300 disabled:opacity-30"
          title="Undo"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          onClick={redo}
          disabled={!canRedo}
          className="rounded p-1.5 text-gray-500 transition-colors hover:text-gray-300 disabled:opacity-30"
          title="Redo"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="h-4 w-px bg-white/10" />

        {/* Edit / Preview toggle */}
        <button
          onClick={() => setMode(mode === "edit" ? "preview" : "edit")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "preview"
              ? "bg-emerald-500/20 text-emerald-400"
              : "bg-white/5 text-gray-400 hover:text-gray-200"
          }`}
        >
          {mode === "preview" ? (
            <>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              Preview
            </>
          )}
        </button>

        {/* Export */}
        <button
          onClick={handleExport}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-gray-400 transition-colors hover:bg-white/5 hover:text-gray-200"
          title="Export JSON"
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </button>

        {/* Reset */}
        <button
          onClick={() => {
            if (confirm("Reset page? This will clear all components.")) {
              resetPage()
            }
          }}
          className="rounded p-1.5 text-gray-600 transition-colors hover:text-red-400"
          title="Reset page"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
