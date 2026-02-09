'use client'

import { useEditorStore } from '@/lib/page-builder/editor-store'
import { useLayerStore } from '@/lib/page-builder/layer-store'
import { NodeRenderer } from './NodeRenderer'
import { SelectionOverlay } from './SelectionOverlay'
import { cn } from '@/lib/utils'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Layers, Plus } from 'lucide-react'

export function Canvas() {
  const { pageData, selectedNodeId, hoveredNodeId, selectNode, viewport, mode } = useEditorStore()
  const { selectLayer } = useLayerStore()
  const isPreview = mode === 'preview'
  const children = pageData.root.children

  const { setNodeRef, isOver } = useDroppable({
    id: 'root',
    data: { type: 'container-drop', nodeId: 'root' },
  })

  const sortableIds = children.map((c) => c.id)

  return (
    <div className="flex flex-col items-center min-h-full" data-canvas-container>
      <div
        ref={setNodeRef}
        className={cn(
          'bg-white text-black transition-all duration-200',
          isPreview ? '' : 'shadow-none',
          'min-h-[800px] relative',
          isOver && !children.length && 'ring-2 ring-[#0055FF]/40 ring-inset'
        )}
        style={{ width: viewport.width, maxWidth: '100%' }}
        onClick={() => { selectNode(null); selectLayer(null) }}
      >
        {children.length > 0 ? (
          <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
            {children.map((child, index) => (
              <NodeRenderer
                key={child.id}
                node={child}
                index={index}
                isSelected={selectedNodeId === child.id}
                isHovered={hoveredNodeId === child.id}
                isPreview={isPreview}
              />
            ))}
          </SortableContext>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center p-8 border-2 border-dashed border-gray-200/50 rounded-lg max-w-xs">
              <div className="w-10 h-10 rounded-lg bg-[#0055FF]/10 flex items-center justify-center mx-auto mb-3">
                <Layers size={18} className="text-[#0055FF]" />
              </div>
              <p className="text-gray-500 text-[13px] font-medium">
                Start building your page
              </p>
              <p className="text-gray-400 text-[12px] mt-1">
                Click components from the sidebar to add them here
              </p>
            </div>
          </div>
        )}

        {/* Bottom drop zone indicator */}
        {isOver && children.length > 0 && (
          <div className="h-[2px] bg-[#0055FF] mx-3 rounded-full opacity-80" />
        )}
      </div>

      {/* Selection & hover overlays */}
      {!isPreview && <SelectionOverlay />}
    </div>
  )
}
