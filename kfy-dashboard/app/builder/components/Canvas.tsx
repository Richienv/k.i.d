'use client'

import { useEditorStore } from '@/lib/page-builder/editor-store'
import { NodeRenderer } from './NodeRenderer'
import { cn } from '@/lib/utils'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Layers, Plus } from 'lucide-react'

export function Canvas() {
  const { pageData, selectedNodeId, hoveredNodeId, selectNode, viewport, mode } = useEditorStore()
  const isPreview = mode === 'preview'
  const children = pageData.root.children

  const { setNodeRef, isOver } = useDroppable({
    id: 'root',
    data: { type: 'canvas-node', nodeId: 'root' },
  })

  const sortableIds = children.map((c) => c.id)

  return (
    <div className="flex flex-col items-center min-h-full">
      <div
        ref={setNodeRef}
        className={cn(
          'bg-white text-black transition-all duration-300',
          isPreview ? '' : 'rounded-lg shadow-[0_0_40px_rgba(0,0,0,0.5)]',
          'min-h-[800px] relative',
          isOver && !children.length && 'ring-2 ring-[#6366f1]/50 ring-inset'
        )}
        style={{ width: viewport.width, maxWidth: '100%' }}
        onClick={() => selectNode(null)}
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
            <div className="text-center p-10 border-2 border-dashed border-gray-200/60 rounded-xl max-w-sm">
              <div className="w-12 h-12 rounded-full bg-[#6366f1]/10 flex items-center justify-center mx-auto mb-4">
                <Layers size={22} className="text-[#6366f1]" />
              </div>
              <p className="text-gray-500 text-[14px] font-medium">
                Start building your page
              </p>
              <p className="text-gray-400 text-[13px] mt-1.5">
                Click components from the sidebar to add them here
              </p>
            </div>
          </div>
        )}

        {/* Bottom drop zone indicator */}
        {isOver && children.length > 0 && (
          <div className="h-1 bg-[#6366f1] mx-4 rounded-full animate-pulse" />
        )}
      </div>
    </div>
  )
}
