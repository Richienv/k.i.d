'use client'

import { useEditorStore } from '@/lib/page-builder/editor-store'
import { cn } from '@/lib/utils'
import {
  Undo2, Redo2, Monitor, Smartphone, Tablet,
  Eye, Download, Play, ChevronLeft, Code
} from 'lucide-react'
import Link from 'next/link'

interface BuilderToolbarProps {
  onGenerateCode?: () => void
  onDeploy?: () => void
}

export function BuilderToolbar({ onGenerateCode, onDeploy }: BuilderToolbarProps) {
  const {
    undo, redo, historyIndex, history,
    viewport, setViewport, mode, setMode,
    exportToJSON
  } = useEditorStore()

  const canUndo = historyIndex >= 0
  const canRedo = historyIndex < history.length - 1
  const isPreview = mode === 'preview'

  const handleExport = () => {
    const json = exportToJSON()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'landing-page.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="h-10 border-b border-[#2a2a2a] bg-[#111111] flex items-center px-4 gap-4">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-1 text-[#a0a0a0] hover:text-[#e6e6e6] transition-colors duration-200"
        >
          <ChevronLeft size={16} />
          <span className="text-sm">Back</span>
        </Link>
        <div className="h-5 w-px bg-[#2a2a2a]" />
        <h1 className="text-[13px] font-semibold text-[#e6e6e6]">Landing Page Builder</h1>
      </div>

      <div className="flex-1 flex items-center justify-center gap-2">
        <div className="flex items-center gap-1 mr-4">
          <button
            onClick={undo}
            disabled={!canUndo}
            className={cn(
              'p-2 rounded-lg transition-colors',
              canUndo ? 'text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6]' : 'text-[#4a4a4a] cursor-not-allowed'
            )}
            title="Undo"
          >
            <Undo2 size={18} />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            className={cn(
              'p-2 rounded-lg transition-colors',
              canRedo ? 'text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6]' : 'text-[#4a4a4a] cursor-not-allowed'
            )}
            title="Redo"
          >
            <Redo2 size={18} />
          </button>
        </div>

        <div className="flex items-center gap-1 bg-[#1a1a1a] rounded-md p-0.5 border border-[#2a2a2a]">
          <button
            onClick={() => setViewport('mobile')}
            className={cn('p-1.5 rounded transition-colors duration-200', viewport.device === 'mobile' ? 'bg-[#6366f1] text-white' : 'text-[#6e6e6e] hover:text-[#e6e6e6] hover:bg-[#252525]')}
            title="Mobile"
          >
            <Smartphone size={16} />
          </button>
          <button
            onClick={() => setViewport('tablet')}
            className={cn('p-1.5 rounded transition-colors duration-200', viewport.device === 'tablet' ? 'bg-[#6366f1] text-white' : 'text-[#6e6e6e] hover:text-[#e6e6e6] hover:bg-[#252525]')}
            title="Tablet"
          >
            <Tablet size={16} />
          </button>
          <button
            onClick={() => setViewport('desktop')}
            className={cn('p-1.5 rounded transition-colors duration-200', viewport.device === 'desktop' ? 'bg-[#6366f1] text-white' : 'text-[#6e6e6e] hover:text-[#e6e6e6] hover:bg-[#252525]')}
            title="Desktop"
          >
            <Monitor size={16} />
          </button>
        </div>

        <button
          onClick={() => setMode(isPreview ? 'edit' : 'preview')}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] font-medium transition-all duration-200 ml-4',
            isPreview ? 'bg-[#6366f1] text-white shadow-[0_0_12px_rgba(99,102,241,0.3)]' : 'bg-[#1a1a1a] text-[#a0a0a0] border border-[#2a2a2a] hover:bg-[#252525] hover:text-[#e6e6e6] hover:border-[#3a3a3a]'
          )}
        >
          <Eye size={16} />
          {isPreview ? 'Edit' : 'Preview'}
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] font-medium text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6] transition-all duration-200"
        >
          <Download size={14} />
          JSON
        </button>
        <button
          onClick={onGenerateCode}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] font-medium text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6] transition-all duration-200"
        >
          <Code size={14} />
          Code
        </button>
        <div className="h-5 w-px bg-[#2a2a2a]" />
        <button
          onClick={onDeploy}
          className="flex items-center gap-2 px-4 py-1.5 rounded-md text-[13px] font-medium bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white hover:from-[#818cf8] hover:to-[#a78bfa] transition-all duration-200 shadow-[0_0_12px_rgba(99,102,241,0.2)]"
        >
          <Play size={16} />
          Deploy
        </button>
      </div>
    </div>
  )
}
