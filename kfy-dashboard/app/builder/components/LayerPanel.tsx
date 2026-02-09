'use client'

import { useState, useMemo, useCallback } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useLayerStore } from '@/lib/page-builder/layer-store'
import { flattenLayerTree, findLayer } from '@/lib/page-builder/layer-utils'
import type { LayerNode, LayerType } from '@/lib/page-builder/layer-types'
import { cn } from '@/lib/utils'
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Search,
  Box,
  Type,
  Image,
  MousePointer2,
  FormInput,
  Link2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  GripVertical,
} from 'lucide-react'

const layerTypeIcons: Record<LayerType, React.ElementType> = {
  container: Box,
  text: Type,
  image: Image,
  component: MousePointer2,
  input: FormInput,
  link: Link2,
}

const layerTypeColors: Record<LayerType, string> = {
  container: '#0055FF',
  text: '#a78bfa',
  image: '#34d399',
  component: '#fbbf24',
  input: '#f472b6',
  link: '#22d3ee',
}

function SortableLayerRow({ layer, depth }: { layer: LayerNode; depth: number }) {
  const {
    selectedLayerId,
    hoveredLayerId,
    selectLayer,
    hoverLayer,
    toggleExpand,
    toggleVisibility,
    toggleLock,
    layerTree,
    reorderLayers,
  } = useLayerStore()

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: layer.id, data: { parentId: layer.parentId, layer } })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  const isSelected = selectedLayerId === layer.id
  const isHovered = hoveredLayerId === layer.id
  const hasChildren = layer.children.length > 0
  const Icon = layerTypeIcons[layer.type] || Box
  const color = layerTypeColors[layer.type] || '#666'
  const indent = 12 + depth * 14
  const isTopLevel = layer.parentId === layerTree.root.id
  const topLevelIndex = isTopLevel
    ? layerTree.root.children.findIndex((c) => c.id === layer.id)
    : -1
  const canMoveUp = isTopLevel && topLevelIndex > 0
  const canMoveDown = isTopLevel && topLevelIndex >= 0 && topLevelIndex < layerTree.root.children.length - 1

  const moveTopLevel = (dir: -1 | 1) => {
    if (!isTopLevel) return
    const oldIndex = topLevelIndex
    const newIndex = oldIndex + dir
    if (oldIndex < 0) return
    if (newIndex < 0 || newIndex >= layerTree.root.children.length) return
    reorderLayers(layerTree.root.id, oldIndex, newIndex)

    const parentEl = document.querySelector(`[data-layer-id="${layerTree.root.id}"]`) as HTMLElement
    if (parentEl) {
      const childEls = Array.from(parentEl.children) as HTMLElement[]
      const activeEl = childEls.find((el) => el.getAttribute('data-layer-id') === layer.id)
      const overLayerId = layerTree.root.children[newIndex]?.id
      const overEl = overLayerId ? childEls.find((el) => el.getAttribute('data-layer-id') === overLayerId) : null
      if (activeEl && overEl) {
        if (newIndex > oldIndex) {
          parentEl.insertBefore(activeEl, overEl.nextSibling)
        } else {
          parentEl.insertBefore(activeEl, overEl)
        }
      }
    }
  }

  return (
    <div ref={setNodeRef} style={style}>
      <div
        className={cn(
          'group flex items-center gap-0.5 h-[24px] pr-1 text-[10px] cursor-pointer mx-0.5 rounded-[4px] transition-colors duration-75',
          isSelected
            ? 'bg-[#0055FF]/20 text-white ring-1 ring-[#0055FF]/30'
            : isHovered
            ? 'bg-[#1a1a1a] text-[#ccc]'
            : 'text-[#888] hover:bg-[#161616] hover:text-[#bbb]'
        )}
        style={{ paddingLeft: `${indent}px` }}
        onClick={(e) => {
          e.stopPropagation()
          selectLayer(layer.id)
          const el = document.querySelector(`[data-layer-id="${layer.id}"]`)
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }}
        onMouseEnter={() => hoverLayer(layer.id)}
        onMouseLeave={() => hoverLayer(null)}
      >
        {/* Drag handle */}
        <div
          {...attributes}
          {...listeners}
          className="flex-shrink-0 w-3 h-3 flex items-center justify-center cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-40 hover:!opacity-80 transition-opacity"
        >
          <GripVertical size={7} />
        </div>

        {/* Expand */}
        {hasChildren ? (
          <button
            onClick={(e) => { e.stopPropagation(); toggleExpand(layer.id) }}
            className="flex-shrink-0 w-3.5 h-3.5 flex items-center justify-center rounded-sm hover:bg-white/8"
          >
            {layer.isExpanded ? <ChevronDown size={9} /> : <ChevronRight size={9} />}
          </button>
        ) : (
          <div className="w-3.5 flex-shrink-0" />
        )}

        {/* Icon */}
        <Icon
          size={10}
          className="flex-shrink-0 ml-0.5"
          style={{ color: isSelected ? '#0055FF' : color }}
        />

        {/* Name */}
        <span className="flex-1 truncate font-medium leading-none ml-1">{layer.name}</span>

        {/* Actions */}
        <div className={cn(
          'flex items-center gap-px flex-shrink-0 transition-opacity',
          isSelected || isHovered ? 'opacity-100' : 'opacity-0'
        )}>
          {isTopLevel && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); if (canMoveUp) moveTopLevel(-1) }}
                disabled={!canMoveUp}
                className={cn('p-0.5 rounded-sm hover:bg-white/8', !canMoveUp && 'opacity-40 cursor-not-allowed')}
                title="Move up"
              >
                <ChevronUp size={9} className={isSelected ? 'text-white/40' : 'text-[#444]'} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); if (canMoveDown) moveTopLevel(1) }}
                disabled={!canMoveDown}
                className={cn('p-0.5 rounded-sm hover:bg-white/8', !canMoveDown && 'opacity-40 cursor-not-allowed')}
                title="Move down"
              >
                <ChevronDown size={9} className={isSelected ? 'text-white/40' : 'text-[#444]'} />
              </button>
            </>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); toggleVisibility(layer.id) }}
            className="p-0.5 rounded-sm hover:bg-white/8"
            title={layer.isVisible ? 'Hide' : 'Show'}
          >
            {layer.isVisible ? (
              <Eye size={9} className={isSelected ? 'text-white/40' : 'text-[#444]'} />
            ) : (
              <EyeOff size={9} className="text-[#f87171]" />
            )}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); toggleLock(layer.id) }}
            className="p-0.5 rounded-sm hover:bg-white/8"
            title={layer.isLocked ? 'Unlock' : 'Lock'}
          >
            {layer.isLocked ? (
              <Lock size={9} className="text-[#fbbf24]" />
            ) : (
              <Unlock size={9} className={isSelected ? 'text-white/40' : 'text-[#444]'} />
            )}
          </button>
        </div>
      </div>

      {layer.isExpanded && hasChildren && (
        <SortableLayerChildren layers={layer.children} depth={depth + 1} parentId={layer.id} />
      )}
    </div>
  )
}

function SortableLayerChildren({ layers, depth, parentId }: { layers: LayerNode[]; depth: number; parentId: string }) {
  const ids = useMemo(() => layers.map((l) => l.id), [layers])
  return (
    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
      {layers.map((child) => (
        <SortableLayerRow key={child.id} layer={child} depth={depth} />
      ))}
    </SortableContext>
  )
}

export function LayerPanel() {
  const { layerTree, reorderLayers } = useLayerStore()
  const [searchQuery, setSearchQuery] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  )

  const filteredChildren = useMemo(() => {
    if (!searchQuery.trim()) return layerTree.root.children
    const query = searchQuery.toLowerCase()
    const allLayers = flattenLayerTree(layerTree.root)
    return allLayers.filter(
      (l) => l.name.toLowerCase().includes(query) || l.type.toLowerCase().includes(query)
    )
  }, [layerTree.root, searchQuery])

  const hasLayers = layerTree.root.children.length > 0
  const totalLayers = useMemo(
    () => flattenLayerTree(layerTree.root).length - 1,
    [layerTree.root]
  )

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const activeData = active.data.current as { parentId: string; layer: LayerNode } | undefined
    const overData = over.data.current as { parentId: string; layer: LayerNode } | undefined
    if (!activeData || !overData) return

    // Only allow reorder within the same parent
    if (activeData.parentId !== overData.parentId) return
    const parentId = activeData.parentId
    if (!parentId) return

    const parent = findLayer(layerTree.root, parentId)
    if (!parent) return

    const oldIndex = parent.children.findIndex((c) => c.id === active.id)
    const newIndex = parent.children.findIndex((c) => c.id === over.id)
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return

    // Update the layer tree
    reorderLayers(parentId, oldIndex, newIndex)

    // Sync DOM order for live preview
    const parentEl = document.querySelector(`[data-layer-id="${parentId}"]`) as HTMLElement
    if (parentEl) {
      const childEls = Array.from(parentEl.children) as HTMLElement[]
      const activeEl = childEls.find((el) => el.getAttribute('data-layer-id') === active.id)
      const overEl = childEls.find((el) => el.getAttribute('data-layer-id') === over.id)
      if (activeEl && overEl) {
        if (newIndex > oldIndex) {
          parentEl.insertBefore(activeEl, overEl.nextSibling)
        } else {
          parentEl.insertBefore(activeEl, overEl)
        }
      }
    }
  }, [layerTree.root, reorderLayers])

  const rootChildIds = useMemo(
    () => layerTree.root.children.map((c) => c.id),
    [layerTree.root.children]
  )

  return (
    <div className="h-full flex flex-col bg-[#111111]">
      {/* Search */}
      <div className="px-2 pt-2 pb-1">
        <div className="relative">
          <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555]" />
          <input
            type="text"
            placeholder="Filter layers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1 bg-[#2a2a2a] border-0 rounded-md text-[10px] text-[#ccc] placeholder:text-[#666] focus:outline-none focus:bg-[#333] transition-colors"
          />
        </div>
      </div>

      {/* Tree */}
      <div className="flex-1 overflow-y-auto framer-scrollbar py-0.5">
        {hasLayers ? (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            {searchQuery ? (
              filteredChildren.map((layer) => (
                <SortableLayerRow key={layer.id} layer={layer} depth={0} />
              ))
            ) : (
              <SortableContext items={rootChildIds} strategy={verticalListSortingStrategy}>
                {layerTree.root.children.map((child) => (
                  <SortableLayerRow key={child.id} layer={child} depth={0} />
                ))}
              </SortableContext>
            )}
          </DndContext>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <Box size={14} className="text-[#333] mb-2" />
            <p className="text-[10px] text-[#555]">No layers yet</p>
            <p className="text-[9px] text-[#3a3a3a] mt-0.5">Add a component to see layers</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {hasLayers && (
        <div className="px-3 py-1 text-[9px] text-[#444] tabular-nums">
          {totalLayers} layer{totalLayers !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  )
}
