"use client"

import { useState } from "react"
import { useDraggable } from "@dnd-kit/core"
import {
  Sparkles,
  Columns2,
  Grid3x3,
  CreditCard,
  Megaphone,
  MousePointerClick,
  Quote,
  FileInput,
  PanelTop,
  PanelBottom,
  Minus,
  Layout,
  Search,
  ChevronDown,
  ChevronRight,
  AlignHorizontalDistributeCenter,
} from "lucide-react"
import {
  componentCategories,
  getComponentsByCategory,
} from "@/lib/page-builder/component-registry"
import type { ComponentDefinition } from "@/lib/page-builder/types"

const iconMap: Record<string, any> = {
  Sparkles,
  Columns2,
  Grid3x3,
  CreditCard,
  Megaphone,
  MousePointerClick,
  Quote,
  FileInput,
  PanelTop,
  PanelBottom,
  Minus,
  Layout,
  AlignHorizontalDistributeCenter,
}

function DraggableComponent({ def }: { def: ComponentDefinition }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `sidebar-${def.id}`,
    data: { type: "sidebar-component", componentId: def.id },
  })

  const Icon = iconMap[def.icon] || Layout

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`group flex cursor-grab items-center gap-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2.5 transition-all hover:border-indigo-500/30 hover:bg-indigo-500/5 active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/[0.06] text-gray-400 transition-colors group-hover:bg-indigo-500/10 group-hover:text-indigo-400">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-gray-300">{def.name}</p>
        <p className="truncate text-[10px] text-gray-500">{def.description}</p>
      </div>
    </div>
  )
}

export function ComponentSidebar() {
  const [search, setSearch] = useState("")
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(componentCategories.map((c) => c.id))
  )

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="flex h-full w-64 flex-col border-r border-white/5 bg-[#0f0f1a]">
      {/* Header */}
      <div className="border-b border-white/5 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-400">
          Components
        </h2>
        <div className="relative mt-3">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search components..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-white/5 bg-white/[0.03] py-2 pl-8 pr-3 text-xs text-gray-300 outline-none placeholder:text-gray-600 focus:border-indigo-500/30"
          />
        </div>
      </div>

      {/* Component List */}
      <div className="flex-1 overflow-y-auto p-3">
        {componentCategories.map((cat) => {
          const components = getComponentsByCategory(cat.id)
          const filtered = search
            ? components.filter(
                (c) =>
                  c.name.toLowerCase().includes(search.toLowerCase()) ||
                  c.description.toLowerCase().includes(search.toLowerCase())
              )
            : components

          if (filtered.length === 0) return null

          const isExpanded = expandedCategories.has(cat.id)
          const CatIcon = iconMap[cat.icon] || Layout

          return (
            <div key={cat.id} className="mb-2">
              <button
                onClick={() => toggleCategory(cat.id)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-gray-500 transition-colors hover:text-gray-300"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
                <CatIcon className="h-3 w-3" />
                {cat.label}
                <span className="ml-auto tabular-nums text-gray-600">
                  {filtered.length}
                </span>
              </button>

              {isExpanded && (
                <div className="mt-1 space-y-1 pl-1">
                  {filtered.map((def) => (
                    <DraggableComponent key={def.id} def={def} />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Footer tip */}
      <div className="border-t border-white/5 p-3">
        <p className="text-center text-[10px] text-gray-600">
          Drag a component onto the canvas to get started
        </p>
      </div>
    </div>
  )
}
