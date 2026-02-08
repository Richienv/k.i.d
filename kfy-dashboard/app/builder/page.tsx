'use client'

import { useState } from 'react'
import { DndContext, DragEndEvent, DragOverlay, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { ComponentSidebar } from './components/ComponentSidebar'
import { PropertiesPanel } from './components/PropertiesPanel'
import { Canvas } from './components/Canvas'
import { BuilderToolbar } from './components/BuilderToolbar'
import { CodePreviewModal } from './components/CodePreviewModal'
import { DeployModal } from './components/DeployModal'

export default function BuilderPage() {
  const { addNode, reorderNodes, pageData } = useEditorStore()
  const [codeModalOpen, setCodeModalOpen] = useState(false)
  const [deployModalOpen, setDeployModalOpen] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return

    const activeData = active.data.current
    const overData = over.data.current

    // New component dropped from sidebar onto canvas
    if (activeData?.type === 'new-component') {
      if (over.id === 'root' || overData?.type === 'existing-node') {
        addNode('root', activeData.componentId as string)
      }
      return
    }

    // Existing node reordered within canvas
    if (activeData?.type === 'existing-node' && overData?.type === 'existing-node') {
      if (active.id === over.id) return
      const oldIndex = activeData.index as number
      const newIndex = overData.index as number
      if (typeof oldIndex === 'number' && typeof newIndex === 'number') {
        reorderNodes('root', oldIndex, newIndex)
      }
    }
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="builder-theme flex h-screen bg-[#0d0d0d] text-[#e6e6e6] overflow-hidden">
        <div className="w-[260px] flex-shrink-0 border-r border-[#2a2a2a] bg-[#111111]">
          <ComponentSidebar />
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <BuilderToolbar onGenerateCode={() => setCodeModalOpen(true)} onDeploy={() => setDeployModalOpen(true)} />
          <div className="flex-1 overflow-auto p-6 bg-[#0d0d0d]">
            <Canvas />
          </div>
        </div>
        <div className="w-[320px] flex-shrink-0 border-l border-[#2a2a2a] bg-[#141414]">
          <PropertiesPanel />
        </div>
      </div>
      <CodePreviewModal open={codeModalOpen} onClose={() => setCodeModalOpen(false)} />
      <DeployModal open={deployModalOpen} onClose={() => setDeployModalOpen(false)} />
    </DndContext>
  )
}
