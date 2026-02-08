"use client"

import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Trash2, Copy, GripVertical, ChevronUp, ChevronDown } from "lucide-react"
import type { NodeData } from "@/lib/page-builder/types"
import { componentRenderers } from "@/lib/page-builder/components"
import { componentRegistry } from "@/lib/page-builder/component-registry"
import { useEditorStore } from "@/lib/page-builder/editor-store"

interface NodeRendererProps {
  node: NodeData
  index: number
}

export function NodeRenderer({ node, index }: NodeRendererProps) {
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId)
  const hoveredNodeId = useEditorStore((s) => s.hoveredNodeId)
  const mode = useEditorStore((s) => s.mode)
  const selectNode = useEditorStore((s) => s.selectNode)
  const hoverNode = useEditorStore((s) => s.hoverNode)
  const removeNode = useEditorStore((s) => s.removeNode)
  const duplicateNode = useEditorStore((s) => s.duplicateNode)
  const moveNode = useEditorStore((s) => s.moveNode)
  const pageData = useEditorStore((s) => s.pageData)

  const isSelected = selectedNodeId === node.id
  const isHovered = hoveredNodeId === node.id
  const def = componentRegistry[node.componentId]
  const Component = componentRenderers[node.componentId]

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: node.id,
    data: { type: "canvas-node", node },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  if (!Component || !def) {
    return (
      <div className="rounded border border-red-300 bg-red-50 px-4 py-8 text-center text-sm text-red-500">
        Unknown component: {node.componentId}
      </div>
    )
  }

  const siblingCount = pageData.root.children.length

  if (mode === "preview") {
    return <Component {...node.props} />
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative transition-all ${
        isSelected
          ? "ring-2 ring-indigo-500 ring-offset-1"
          : isHovered
          ? "ring-1 ring-indigo-300 ring-offset-1"
          : ""
      }`}
      onClick={(e) => {
        e.stopPropagation()
        selectNode(node.id)
      }}
      onMouseEnter={() => hoverNode(node.id)}
      onMouseLeave={() => hoverNode(null)}
    >
      {/* Component label */}
      {(isSelected || isHovered) && (
        <div className="absolute -top-6 left-0 z-20 flex items-center gap-1 rounded-t bg-indigo-500 px-2 py-0.5 text-[10px] font-medium text-white">
          <span
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="h-3 w-3" />
          </span>
          {def.name}
        </div>
      )}

      {/* Toolbar */}
      {isSelected && (
        <div className="absolute -top-6 right-0 z-20 flex items-center gap-0.5 rounded-t bg-indigo-500 px-1">
          <button
            onClick={(e) => {
              e.stopPropagation()
              if (index > 0) moveNode(node.id, "root", index - 1)
            }}
            disabled={index === 0}
            className="p-0.5 text-white/70 transition-colors hover:text-white disabled:opacity-30"
            title="Move up"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              if (index < siblingCount - 1) moveNode(node.id, "root", index + 1)
            }}
            disabled={index >= siblingCount - 1}
            className="p-0.5 text-white/70 transition-colors hover:text-white disabled:opacity-30"
            title="Move down"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              duplicateNode(node.id)
            }}
            className="p-0.5 text-white/70 transition-colors hover:text-white"
            title="Duplicate"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              removeNode(node.id)
            }}
            className="p-0.5 text-white/70 transition-colors hover:text-white"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Actual component render */}
      <div className="pointer-events-none">
        <Component {...node.props} />
      </div>
    </div>
  )
}
