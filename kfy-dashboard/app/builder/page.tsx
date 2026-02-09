'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { DndContext, DragStartEvent, DragEndEvent, DragOverlay, PointerSensor, useSensor, useSensors, pointerWithin, rectIntersection, closestCenter, MeasuringStrategy } from '@dnd-kit/core'
import { componentRegistry } from '@/lib/page-builder/component-registry'
import type { NodeData } from '@/lib/page-builder/types'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { useLayerStore } from '@/lib/page-builder/layer-store'
import { ComponentsTab, LibraryTab } from './components/ComponentSidebar'
import { LayerPanel } from './components/LayerPanel'
import { PropertiesPanel } from './components/PropertiesPanel'
import { Canvas } from './components/Canvas'
import { BuilderToolbar } from './components/BuilderToolbar'
import { PreviewToolbar } from './components/PreviewToolbar'
import { CodePreviewModal } from './components/CodePreviewModal'
import { DeployModal } from './components/DeployModal'
import { cn } from '@/lib/utils'
import { Blocks, Sparkles, Layers, GripVertical } from 'lucide-react'
import { DragLayerDetector, getDropTargetLayer, clearDropTargetLayer } from './components/DragLayerDetector'

type LeftPanelTab = 'components' | 'library' | 'layers'

export default function BuilderPage() {
  const { addNode, addNodeSmart, reorderNodes, removeNode, selectedNodeId, pageData, mode, setMode } = useEditorStore()
  const [codeModalOpen, setCodeModalOpen] = useState(false)
  const [deployModalOpen, setDeployModalOpen] = useState(false)
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('components')
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(300)
  const [isResizing, setIsResizing] = useState(false)
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [activeDragComponentId, setActiveDragComponentId] = useState<string | null>(null)
  const resizeRef = useRef<{ startX: number; startWidth: number } | null>(null)
  const isPreview = mode === 'preview'

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsResizing(true)
    resizeRef.current = { startX: e.clientX, startWidth: leftSidebarWidth }
  }, [leftSidebarWidth])

  useEffect(() => {
    if (!isResizing) return

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeRef.current) return
      const delta = e.clientX - resizeRef.current.startX
      const newWidth = Math.max(200, Math.min(500, resizeRef.current.startWidth + delta))
      setLeftSidebarWidth(newWidth)
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      resizeRef.current = null
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing])

  // Keyboard shortcuts: 1 = Components, 2 = 21st.dev, 3 = Layers, 4 = Assets
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) return

      if (e.key === '1' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        setLeftTab('components')
      } else if (e.key === '2' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        setLeftTab('library')
      } else if (e.key === '3' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        setLeftTab('layers')
      } else if ((e.key === 'Backspace' || e.key === 'Delete') && !e.metaKey && !e.ctrlKey) {
        const { selectedNodeId, mode, hideInstalledLayer, pageData } = useEditorStore.getState()
        const { selectedLayerId, removeLayer, selectLayer } = useLayerStore.getState()
        if (selectedNodeId && mode !== 'preview') {
          e.preventDefault()

          // Check if we're deleting an inner layer of an installed section (not the component root)
          if (selectedLayerId && selectedLayerId !== selectedNodeId) {
            // Find the node to check if it's an installed 21st.dev component
            const findNodeById = (root: NodeData, id: string): NodeData | null => {
              if (root.id === id) return root
              for (const child of root.children) {
                const found = findNodeById(child, id)
                if (found) return found
              }
              return null
            }
            const node = findNodeById(pageData.root, selectedNodeId)
            if (node && node.componentId.startsWith('21-custom-')) {
              // Hide just this inner element, don't delete the whole section
              hideInstalledLayer(selectedNodeId, selectedLayerId)
              removeLayer(selectedLayerId)
              selectLayer(selectedNodeId) // Select parent component after deletion
              return
            }
          }

          // Default: remove the entire node
          removeNode(selectedNodeId)
        }
      } else if (e.key === 'Escape') {
        const { mode, setMode } = useEditorStore.getState()
        if (mode === 'preview') {
          e.preventDefault()
          setMode('edit')
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [removeNode, setMode])

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  )

  // Helper to find parent of a node in the tree
  const findParentInTree = (root: NodeData, targetId: string): NodeData | null => {
    for (const child of root.children) {
      if (child.id === targetId) return root
      const found = findParentInTree(child, targetId)
      if (found) return found
    }
    return null
  }

  // Custom collision detection: prefer container-drop zones for new components
  const collisionDetection = (args: any) => {
    const isNewComponent = args.active?.data?.current?.type === 'new-component'

    // Helper to find container-drop zones in collision results
    const findContainerDrops = (collisions: any[]) =>
      collisions.filter((c: any) => c.data?.droppableContainer?.data?.current?.type === 'container-drop')

    // Helper to prefer specific container over root
    const pickBestContainer = (containers: any[]) => {
      const nonRoot = containers.find((c: any) => c.id !== 'root')
      return nonRoot || containers[0]
    }

    // For new components: strongly prefer container-drop zones
    if (isNewComponent) {
      // Try rectIntersection first (most reliable in scrollable containers)
      const rectCollisions = rectIntersection(args)
      const rectContainers = findContainerDrops(rectCollisions)
      if (rectContainers.length > 0) return [pickBestContainer(rectContainers)]

      // Try pointerWithin for precision
      const pointerCollisions = pointerWithin(args)
      const pointerContainers = findContainerDrops(pointerCollisions)
      if (pointerContainers.length > 0) return [pickBestContainer(pointerContainers)]

      // Also accept existing-node droppables (from useSortable) as fallback
      // so we can resolve their parent section in handleDragEnd
      if (rectCollisions.length > 0) return rectCollisions
      if (pointerCollisions.length > 0) return pointerCollisions

      return closestCenter(args)
    }

    // For reordering existing nodes
    const rectCollisions = rectIntersection(args)
    if (rectCollisions.length > 0) {
      const containerDrop = findContainerDrops(rectCollisions)
      if (containerDrop.length > 0) return [containerDrop[0]]
      return rectCollisions
    }
    
    const pointerCollisions = pointerWithin(args)
    if (pointerCollisions.length > 0) return pointerCollisions
    
    return closestCenter(args)
  }

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event
    setActiveDragId(active.id as string)
    if (active.data.current?.type === 'new-component') {
      setActiveDragComponentId(active.data.current.componentId as string)
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    
    // Capture layer-aware drop target before clearing state
    const dropTargetLayer = getDropTargetLayer()
    clearDropTargetLayer()
    
    // Clear drag state
    setActiveDragId(null)
    setActiveDragComponentId(null)
    
    const activeData = active.data.current

    // New component dropped from sidebar onto canvas
    if (activeData?.type === 'new-component') {
      const componentId = activeData.componentId as string
      
      // Layer-aware drop: if we detected a specific inner layer, use its owner node
      if (dropTargetLayer?.nodeId) {
        addNode(dropTargetLayer.nodeId, componentId)
        return
      }
      
      if (!over) {
        // No drop target detected - still use smart insertion so drag always works
        addNodeSmart(componentId)
        return
      }
      
      const overData = over.data.current
      
      // If dropped on a container drop zone, add to that container
      if (overData?.type === 'container-drop' && overData.nodeId) {
        addNode(overData.nodeId as string, componentId)
        return
      }
      
      // If the over.id ends with '-drop', extract nodeId from it
      const overId = over.id as string
      if (overId.endsWith('-drop')) {
        const extractedNodeId = overId.replace('-drop', '')
        addNode(extractedNodeId, componentId)
        return
      }
      
      // If dropped on an existing node that's inside a section, add to that section
      if (overData?.type === 'existing-node' && overData.nodeId) {
        const root = useEditorStore.getState().pageData.root
        const parent = findParentInTree(root, overData.nodeId as string)
        if (parent && parent.id !== 'root') {
          addNode(parent.id, componentId)
          return
        }
      }
      
      // Fallback: smart insertion
      addNodeSmart(componentId)
      return
    }

    // Existing node reordered within canvas
    if (activeData?.type === 'existing-node') {
      const root = useEditorStore.getState().pageData.root
      const activeParent = findParentInTree(root, active.id as string)
      
      // First, try layer-aware reordering using dropTargetLayer
      // This works for children inside installed sections (portaled)
      if (dropTargetLayer?.layerId && activeParent) {
        // Check if the drop target is a sibling (same parent)
        const targetParent = findParentInTree(root, dropTargetLayer.layerId)
        if (targetParent && targetParent.id === activeParent.id) {
          const oldIndex = activeParent.children.findIndex(c => c.id === active.id)
          const newIndex = activeParent.children.findIndex(c => c.id === dropTargetLayer.layerId)
          if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
            reorderNodes(activeParent.id, oldIndex, newIndex)
            return
          }
        }
      }
      
      // Fallback: standard dnd-kit collision detection
      if (!over) return
      const overData = over.data.current
      
      if (overData?.type === 'existing-node') {
        if (active.id === over.id) return
        
        const overParent = findParentInTree(root, over.id as string)
      
        if (activeParent && overParent && activeParent.id === overParent.id) {
          const oldIndex = activeData.index as number
          const newIndex = overData.index as number
          if (typeof oldIndex === 'number' && typeof newIndex === 'number') {
            reorderNodes(activeParent.id, oldIndex, newIndex)
          }
        }
      }
    }
  }

  const tabs = [
    { id: 'components' as LeftPanelTab, label: 'Components', icon: Blocks, shortcut: '1' },
    { id: 'library' as LeftPanelTab, label: '21st.dev', icon: Sparkles, shortcut: '2' },
    { id: 'layers' as LeftPanelTab, label: 'Layers', icon: Layers, shortcut: '3' },
  ]

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      measuring={{
        droppable: { strategy: MeasuringStrategy.Always },
      }}
    >
      <div className="builder-theme flex h-screen bg-[#0a0a0a] text-[#e6e6e6] overflow-hidden">
        {/* Left Sidebar - hidden in preview mode */}
        <div 
          className={cn(
            'flex-shrink-0 bg-[#111111] flex flex-col transition-all duration-300 ease-in-out overflow-hidden',
            isPreview ? 'w-0 opacity-0' : 'opacity-100'
          )}
          style={{ width: isPreview ? 0 : leftSidebarWidth }}
        >
          <div className="flex items-center h-10 px-1 gap-0.5 flex-shrink-0 bg-[#111111]">
            {tabs.map((tab) => {
              const active = leftTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setLeftTab(tab.id)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 h-7 rounded-md text-[10px] font-medium tracking-wide transition-all duration-100',
                    active
                      ? 'bg-[#1e1e1e] text-white shadow-sm'
                      : 'text-[#555] hover:text-[#999] hover:bg-[#1a1a1a]'
                  )}
                  title={`${tab.label} (${tab.shortcut})`}
                >
                  <tab.icon size={14} className={active ? 'text-[#0055FF]' : ''} />
                </button>
              )
            })}
          </div>

          <div className="flex-1 overflow-y-auto framer-scrollbar">
            {leftTab === 'components' && <ComponentsTab />}
            {leftTab === 'library' && <LibraryTab />}
            {leftTab === 'layers' && <LayerPanel />}
          </div>
        </div>

        {/* Resizable divider - hidden in preview mode */}
        {!isPreview && (
          <div
            onMouseDown={handleMouseDown}
            className={cn(
              'w-[3px] flex-shrink-0 cursor-col-resize transition-colors duration-100',
              isResizing ? 'bg-[#0055FF]' : 'bg-[#1f1f1f] hover:bg-[#2a2a2a]'
            )}
          />
        )}

        <div className="flex-1 flex flex-col min-w-0">
          {isPreview ? (
            <PreviewToolbar />
          ) : (
            <BuilderToolbar onGenerateCode={() => setCodeModalOpen(true)} onPublish={() => setDeployModalOpen(true)} />
          )}
          <div className={cn(
            'flex-1 overflow-auto bg-[#0a0a0a]',
            isPreview ? 'p-0' : 'p-5'
          )}>
            <Canvas />
          </div>
        </div>

        {/* Right Sidebar - hidden in preview mode */}
        <div className={cn(
          'flex-shrink-0 bg-[#111111] transition-all duration-300 ease-in-out overflow-hidden',
          isPreview ? 'w-0 opacity-0' : 'w-[280px] opacity-100'
        )}>
          <PropertiesPanel />
        </div>
      </div>

      <style jsx global>{`
        .framer-scrollbar::-webkit-scrollbar { width: 5px; }
        .framer-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .framer-scrollbar::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 10px; }
        .framer-scrollbar::-webkit-scrollbar-thumb:hover { background: #3a3a3a; }
      `}</style>

      <CodePreviewModal open={codeModalOpen} onClose={() => setCodeModalOpen(false)} />
      <DeployModal open={deployModalOpen} onClose={() => setDeployModalOpen(false)} />
      
      {/* Framer-like layer detection during drag */}
      <DragLayerDetector />
      
      {/* Drag overlay for visual feedback when dragging from sidebar */}
      <DragOverlay dropAnimation={null}>
        {activeDragComponentId ? (
          <div data-dnd-overlay className="flex items-center gap-2 px-3 py-2 bg-[#1a1a1a] border border-[#0055FF] rounded-lg shadow-xl text-white text-sm pointer-events-none">
            <GripVertical size={14} className="text-[#0055FF]" />
            <span>{componentRegistry[activeDragComponentId]?.name || activeDragComponentId}</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
