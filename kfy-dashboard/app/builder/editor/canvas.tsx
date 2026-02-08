"use client"

import { useDroppable } from "@dnd-kit/core"
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { useEditorStore } from "@/lib/page-builder/editor-store"
import { NodeRenderer } from "./node-renderer"
import { Plus } from "lucide-react"

export function Canvas() {
  const pageData = useEditorStore((s) => s.pageData)
  const viewport = useEditorStore((s) => s.viewport)
  const mode = useEditorStore((s) => s.mode)
  const selectNode = useEditorStore((s) => s.selectNode)

  const children = pageData.root.children
  const childIds = children.map((c) => c.id)

  const { setNodeRef, isOver } = useDroppable({
    id: "canvas-drop-zone",
    data: { type: "canvas", accepts: "sidebar-component" },
  })

  return (
    <div className="flex h-full flex-col items-center overflow-auto bg-[#1a1a2e] p-6">
      {/* Device frame */}
      <div
        className="relative transition-all duration-300"
        style={{
          width: mode === "preview" ? "100%" : `${viewport.width}px`,
          maxWidth: "100%",
        }}
      >
        {/* Canvas content */}
        <div
          ref={setNodeRef}
          className={`min-h-[600px] bg-white shadow-2xl transition-all ${
            mode === "edit" ? "rounded-lg" : ""
          } ${isOver ? "ring-2 ring-indigo-400 ring-offset-4 ring-offset-[#1a1a2e]" : ""}`}
          onClick={() => selectNode(null)}
        >
          {children.length === 0 ? (
            <div className="flex min-h-[600px] flex-col items-center justify-center gap-4 p-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
                <Plus className="h-8 w-8 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Start Building
                </h3>
                <p className="mt-1 max-w-xs text-sm text-gray-500">
                  Drag components from the left sidebar and drop them here to
                  build your landing page.
                </p>
              </div>
            </div>
          ) : (
            <SortableContext
              items={childIds}
              strategy={verticalListSortingStrategy}
            >
              <div className="relative">
                {children.map((node, index) => (
                  <NodeRenderer key={node.id} node={node} index={index} />
                ))}
              </div>
            </SortableContext>
          )}

          {/* Drop indicator when dragging */}
          {isOver && children.length > 0 && (
            <div className="mx-4 border-2 border-dashed border-indigo-400 bg-indigo-50/50 py-6 text-center text-sm text-indigo-500">
              Drop here to add component
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
