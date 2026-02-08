"use client"

import { useState, useCallback } from "react"
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core"
import { arrayMove } from "@dnd-kit/sortable"
import { useEditorStore } from "@/lib/page-builder/editor-store"
import { componentRegistry } from "@/lib/page-builder/component-registry"
import { ComponentSidebar } from "./component-sidebar"
import { Canvas } from "./canvas"
import { PropertiesPanel } from "./properties-panel"
import { EditorToolbar } from "./editor-toolbar"

export function PageEditor() {
  const addNode = useEditorStore((s) => s.addNode)
  const moveNode = useEditorStore((s) => s.moveNode)
  const pageData = useEditorStore((s) => s.pageData)
  const mode = useEditorStore((s) => s.mode)

  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [activeDragType, setActiveDragType] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  )

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event
    setActiveDragId(active.id as string)
    setActiveDragType(active.data.current?.type || null)
  }, [])

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      setActiveDragId(null)
      setActiveDragType(null)

      if (!over) return

      const activeData = active.data.current
      const overData = over.data.current

      // Dropping from sidebar onto canvas
      if (activeData?.type === "sidebar-component") {
        const componentId = activeData.componentId as string

        if (over.id === "canvas-drop-zone" || overData?.type === "canvas") {
          addNode("root", componentId)
          return
        }

        // Dropping onto an existing canvas node - insert after it
        if (overData?.type === "canvas-node") {
          const overNode = overData.node
          const children = pageData.root.children
          const overIndex = children.findIndex((c) => c.id === overNode.id)
          if (overIndex >= 0) {
            addNode("root", componentId, overIndex + 1)
          }
          return
        }

        // Fallback: add to end
        addNode("root", componentId)
        return
      }

      // Reordering within canvas
      if (activeData?.type === "canvas-node" && overData?.type === "canvas-node") {
        const children = pageData.root.children
        const oldIndex = children.findIndex((c) => c.id === active.id)
        const newIndex = children.findIndex((c) => c.id === over.id)

        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          moveNode(active.id as string, "root", newIndex)
        }
      }
    },
    [addNode, moveNode, pageData.root.children]
  )

  // Get drag overlay content
  const getDragOverlay = () => {
    if (!activeDragId) return null

    if (activeDragType === "sidebar-component") {
      const componentId = activeDragId.replace("sidebar-", "")
      const def = componentRegistry[componentId]
      if (!def) return null

      return (
        <div className="rounded-lg border border-indigo-500/30 bg-[#1a1a2e] px-4 py-3 shadow-2xl">
          <p className="text-xs font-medium text-indigo-400">{def.name}</p>
          <p className="text-[10px] text-gray-500">{def.description}</p>
        </div>
      )
    }

    return null
  }

  return (
    <div className="flex h-screen flex-col bg-[#0a0a14]">
      <EditorToolbar />

      <div className="flex flex-1 overflow-hidden">
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {/* Left: Component sidebar (hidden in preview) */}
          {mode === "edit" && <ComponentSidebar />}

          {/* Center: Canvas */}
          <div className="flex-1 overflow-hidden">
            <Canvas />
          </div>

          {/* Right: Properties panel (hidden in preview) */}
          {mode === "edit" && <PropertiesPanel />}

          <DragOverlay dropAnimation={null}>{getDragOverlay()}</DragOverlay>
        </DndContext>
      </div>
    </div>
  )
}
