'use client'

import { useState, useCallback } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { componentRegistry } from '@/lib/page-builder/component-registry'
import { componentRenderers } from '@/lib/page-builder/components'
import { TwentyFirstFallback } from '@/lib/page-builder/components/twenty-first-fallback'
import { useInstalledComponent, InstalledFallback } from '@/lib/page-builder/components/InstalledComponentLoader'
import { cn } from '@/lib/utils'
import { Trash2, Copy, GripVertical, ChevronUp, ChevronDown, Type } from 'lucide-react'
import type { NodeData } from '@/lib/page-builder/types'

interface NodeRendererProps {
  node: NodeData
  index: number
  isSelected: boolean
  isHovered?: boolean
  isPreview?: boolean
}

export function NodeRenderer({ node, index, isSelected, isHovered, isPreview = false }: NodeRendererProps) {
  const { selectNode, hoverNode, removeNode, duplicateNode, reorderNodes, updateNodeProps, pageData } = useEditorStore()
  const componentDef = componentRegistry[node.componentId]
  const BuiltinComponent = componentRenderers[node.componentId]
  
  // ALL HOOKS MUST BE CALLED FIRST - before any conditional logic
  // Check if this is an installed custom 21st.dev component
  const isInstalledCustom = node.componentId.startsWith('21-custom-')
  const { Component: InstalledComponent, loading: installedLoading, error: installedError } = useInstalledComponent(
    isInstalledCustom ? node.componentId : ''
  )
  
  // useSortable must be called unconditionally
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: node.id,
    disabled: isPreview,
    data: { type: 'existing-node', nodeId: node.id, index },
  })

  const [editingProp, setEditingProp] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  // useCallback MUST be called unconditionally (before any early returns)
  const handleInlineEditSave = useCallback(() => {
    if (editingProp) {
      updateNodeProps(node.id, { [editingProp]: editValue })
      setEditingProp(null)
    }
  }, [editingProp, editValue, node.id, updateNodeProps])

  // --- All hooks are now above this line ---

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const siblingCount = pageData.root.children.length
  const canMoveUp = index > 0
  const canMoveDown = index < siblingCount - 1

  // Determine which component to render (after all hooks)
  let Component: React.ComponentType<any> | null = null
  if (BuiltinComponent) {
    Component = BuiltinComponent
  } else if (isInstalledCustom && InstalledComponent) {
    Component = InstalledComponent
  } else if (node.componentId.startsWith('21-')) {
    Component = TwentyFirstFallback
  }

  // Show loading state for installed components being resolved
  if (isInstalledCustom && installedLoading) {
    return (
      <div className="flex items-center justify-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <div className="text-center">
          <div className="animate-spin w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-xs text-gray-500">Loading component...</p>
        </div>
      </div>
    )
  }

  // Show fallback for installed components that failed to load
  if (isInstalledCustom && (!Component || installedError)) {
    return <InstalledFallback name={componentDef?.name || node.componentId} error={installedError || undefined} />
  }

  if (!componentDef || !Component) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
        Unknown component: {node.componentId}
      </div>
    )
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    selectNode(node.id)
  }

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    // Find the first text prop to enable inline editing
    const textProp = componentDef.propsSchema.find(
      (p) => p.type === 'string' && (p.name === 'headline' || p.name === 'brandName' || p.name === 'heading')
    ) || componentDef.propsSchema.find((p) => p.type === 'string')
    if (textProp) {
      const mergedProps = { ...componentDef.defaultProps, ...node.props }
      setEditingProp(textProp.name)
      setEditValue(mergedProps[textProp.name] || '')
    }
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    removeNode(node.id)
  }

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation()
    duplicateNode(node.id)
  }

  const handleMoveUp = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (canMoveUp) reorderNodes('root', index, index - 1)
  }

  const handleMoveDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (canMoveDown) reorderNodes('root', index, index + 1)
  }

  const mergedProps = { ...componentDef.defaultProps, ...node.props }
  const renderProps = Component === TwentyFirstFallback
    ? { ...mergedProps, __componentId: node.componentId }
    : mergedProps

  if (isPreview) {
    return <Component {...renderProps} />
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => hoverNode(node.id)}
      onMouseLeave={() => hoverNode(null)}
      className={cn(
        'relative group transition-all duration-200',
        isSelected && 'ring-2 ring-[#6366f1] z-10',
        isDragging && 'opacity-30 scale-[0.98]',
        !isSelected && isHovered && 'ring-1 ring-[#6366f1]/40',
        !isSelected && !isHovered && 'hover:ring-1 hover:ring-[#3a3a3a]'
      )}
    >
      {/* Drag handle — visible on hover */}
      {!isDragging && (
        <div
          {...attributes}
          {...listeners}
          className={cn(
            'absolute -left-10 top-1/2 -translate-y-1/2 z-50 cursor-grab active:cursor-grabbing',
            'p-1.5 rounded-md bg-[#1e1e1e] border border-[#2a2a2a] shadow-lg',
            'opacity-0 group-hover:opacity-100 transition-opacity duration-200'
          )}
          title="Drag to reorder"
        >
          <GripVertical size={14} className="text-[#6e6e6e]" />
        </div>
      )}

      {/* Floating toolbar */}
      {isSelected && (
        <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-[#111111] text-white px-1.5 py-1 rounded-md text-xs z-50 shadow-xl border border-[#2a2a2a]">
          <span className="font-medium px-1.5 text-[#818cf8]">{componentDef.name}</span>
          <div className="w-px h-4 bg-[#2a2a2a] mx-0.5" />
          <button
            onClick={handleMoveUp}
            disabled={!canMoveUp}
            className={cn('p-1 rounded', canMoveUp ? 'hover:bg-[#252525]' : 'opacity-30 cursor-not-allowed')}
            title="Move up"
          >
            <ChevronUp size={13} />
          </button>
          <button
            onClick={handleMoveDown}
            disabled={!canMoveDown}
            className={cn('p-1 rounded', canMoveDown ? 'hover:bg-[#252525]' : 'opacity-30 cursor-not-allowed')}
            title="Move down"
          >
            <ChevronDown size={13} />
          </button>
          <div className="w-px h-4 bg-[#2a2a2a] mx-0.5" />
          <button onClick={handleDuplicate} className="p-1 hover:bg-[#252525] rounded transition-colors duration-200" title="Duplicate">
            <Copy size={13} />
          </button>
          <button onClick={handleDelete} className="p-1 hover:bg-[#ef4444]/80 rounded transition-colors duration-200" title="Delete">
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Component label on hover */}
      {!isSelected && isHovered && (
        <div className="absolute -top-6 left-2 px-2 py-0.5 bg-[#1e1e1e] text-[#e6e6e6] text-[10px] font-medium rounded z-40 shadow-lg border border-[#2a2a2a]">
          {componentDef.name}
        </div>
      )}

      {/* Inline edit overlay */}
      {editingProp && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/20 backdrop-blur-[1px] rounded" onClick={(e) => e.stopPropagation()}>
          <div className="bg-[#1e1e1e] rounded-lg shadow-2xl border border-[#2a2a2a] p-4 min-w-[300px] max-w-[500px]">
            <div className="flex items-center gap-2 mb-2">
              <Type size={14} className="text-[#6366f1]" />
              <span className="text-xs font-medium text-[#a0a0a0] uppercase tracking-wide">{editingProp}</span>
            </div>
            <input
              autoFocus
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleInlineEditSave()
                if (e.key === 'Escape') setEditingProp(null)
              }}
              onBlur={handleInlineEditSave}
              className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#2a2a2a] rounded-md text-sm text-[#e6e6e6] focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent"
            />
            <p className="text-[10px] text-[#6e6e6e] mt-1.5">Press Enter to save, Escape to cancel</p>
          </div>
        </div>
      )}

      {/* Render the actual component */}
      <div className={cn(editingProp ? 'pointer-events-none opacity-60' : 'pointer-events-none')}>
        <Component {...renderProps} />
      </div>
    </div>
  )
}
