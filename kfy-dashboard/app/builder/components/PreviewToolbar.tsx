'use client'

import { useEditorStore } from '@/lib/page-builder/editor-store'
import { cn } from '@/lib/utils'
import { Monitor, Smartphone, Tablet, X, Share2 } from 'lucide-react'

export function PreviewToolbar() {
  const { viewport, setViewport, setMode, pageData } = useEditorStore()

  return (
    <div className="h-10 bg-[#111111] flex items-center justify-between px-4">
      {/* Left: Page name */}
      <div className="text-[11px] font-medium text-[#888]">
        Preview: {pageData.name || 'Untitled'}
      </div>

      {/* Center: Device toggles */}
      <div className="flex items-center gap-0.5 bg-[#161616] rounded-md p-0.5">
        <button
          onClick={() => setViewport('mobile')}
          className={cn(
            'p-1.5 rounded transition-colors duration-150',
            viewport.device === 'mobile'
              ? 'bg-[#0055FF]/20 text-white'
              : 'text-[#666] hover:text-[#ddd] hover:bg-[#1e1e1e]'
          )}
          title="Mobile"
        >
          <Smartphone size={15} />
        </button>
        <button
          onClick={() => setViewport('tablet')}
          className={cn(
            'p-1.5 rounded transition-colors duration-150',
            viewport.device === 'tablet'
              ? 'bg-[#0055FF]/20 text-white'
              : 'text-[#666] hover:text-[#ddd] hover:bg-[#1e1e1e]'
          )}
          title="Tablet"
        >
          <Tablet size={15} />
        </button>
        <button
          onClick={() => setViewport('desktop')}
          className={cn(
            'p-1.5 rounded transition-colors duration-150',
            viewport.device === 'desktop'
              ? 'bg-[#0055FF]/20 text-white'
              : 'text-[#666] hover:text-[#ddd] hover:bg-[#1e1e1e]'
          )}
          title="Desktop"
        >
          <Monitor size={15} />
        </button>
      </div>

      {/* Right: Share and Exit */}
      <div className="flex items-center gap-2">
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#888] hover:bg-[#1e1e1e] hover:text-[#ddd] transition-all duration-150"
          title="Share preview"
        >
          <Share2 size={13} />
          Share
        </button>
        <button
          onClick={() => setMode('edit')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#888] hover:bg-[#1e1e1e] hover:text-[#ddd] transition-all duration-150"
          title="Exit Preview (Esc)"
        >
          <X size={14} />
          Exit Preview
        </button>
      </div>
    </div>
  )
}
