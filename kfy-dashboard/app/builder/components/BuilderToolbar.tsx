'use client'

import { useEditorStore } from '@/lib/page-builder/editor-store'
import { cn } from '@/lib/utils'
import {
  Undo2, Redo2, Monitor, Smartphone, Tablet,
  Download, Play, ChevronLeft, Code, Rocket, UserPlus, Loader2
} from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, useRef, useEffect } from 'react'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'

interface BuilderToolbarProps {
  onGenerateCode?: () => void
  onPublish?: () => void
}

export function BuilderToolbar({ onGenerateCode, onPublish }: BuilderToolbarProps) {
  const {
    undo, redo, historyIndex, history,
    viewport, setViewport, mode, setMode,
    exportToJSON,
    pageData,
    setPageName
  } = useEditorStore()

  const canUndo = historyIndex >= 0
  const canRedo = historyIndex < history.length - 1
  const isPreview = mode === 'preview'

  const [exporting, setExporting] = useState(false)

  const toolItems = useMemo(() => [
    { id: 'insert', label: 'Insert' },
    { id: 'layout', label: 'Layout' },
    { id: 'text', label: 'Text' },
    { id: 'vector', label: 'Vector' },
    { id: 'cms', label: 'CMS' },
  ] as const, [])

  const [activeTool, setActiveTool] = useState<(typeof toolItems)[number]['id']>('insert')

  const [renaming, setRenaming] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const nameInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (renaming) nameInputRef.current?.focus()
  }, [renaming])

  const commitName = () => {
    const next = nameDraft.trim()
    setRenaming(false)
    setPageName(next)
  }

  const cancelName = () => {
    setRenaming(false)
    setNameDraft('')
  }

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

  const handleDownload = async () => {
    setExporting(true)
    try {
      const res = await fetch('/api/builder/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageData }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        alert(`Export failed: ${err.error || 'Unknown error'}`)
        return
      }

      const data = await res.json() as {
        files: { path: string; content: string }[]
        binaryFiles?: { path: string; base64: string }[]
      }

      const zip = new JSZip()
      const slug = pageData.slug || 'landing-page'
      const rootFolder = zip.folder(slug)!
      for (const file of data.files) rootFolder.file(file.path, file.content)

      if (data.binaryFiles) {
        for (const bf of data.binaryFiles) {
          rootFolder.file(bf.path, bf.base64, { base64: true })
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' })
      saveAs(blob, `${slug}.zip`)
    } catch (err: any) {
      console.error('Export error:', err)
      alert(`Export failed: ${err.message}`)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="h-10 bg-[#111111] flex items-center px-3 gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <Link
          href="/dashboard"
          className="flex items-center gap-1 text-[#888] hover:text-[#e6e6e6] transition-colors duration-150"
        >
          <ChevronLeft size={14} />
          <span className="text-[11px] font-medium">Back</span>
        </Link>

        <div className="h-5 w-px bg-[#2a2a2a]" />

        <div className="flex items-center gap-0.5">
          {toolItems.map((t) => {
            const active = activeTool === t.id
            return (
              <button
                key={t.id}
                onClick={() => setActiveTool(t.id)}
                className={cn(
                  'px-2 py-1 rounded text-[11px] font-medium transition-colors duration-100',
                  active
                    ? 'bg-[#1e1e1e] text-[#e6e6e6]'
                    : 'text-[#777] hover:text-[#cfcfcf] hover:bg-[#161616]'
                )}
              >
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center min-w-0">
        {renaming ? (
          <input
            ref={nameInputRef}
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commitName()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                cancelName()
              }
            }}
            className="w-full max-w-[320px] px-2 py-1 bg-[#161616] rounded-md text-[11px] font-semibold text-[#e6e6e6] text-center focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onDoubleClick={() => {
              setNameDraft(pageData.name || '')
              setRenaming(true)
            }}
            className="text-[11px] font-semibold text-[#e6e6e6] truncate max-w-[320px] hover:bg-[#161616] px-2 py-1 rounded-md transition-colors"
            title="Double-click to rename"
          >
            {pageData.name || 'Untitled'}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={undo}
            disabled={!canUndo}
            className={cn(
              'p-1.5 rounded-md transition-colors duration-150',
              canUndo ? 'text-[#888] hover:bg-[#1e1e1e] hover:text-[#e6e6e6]' : 'text-[#3a3a3a] cursor-not-allowed'
            )}
            title="Undo"
          >
            <Undo2 size={16} />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            className={cn(
              'p-1.5 rounded-md transition-colors duration-150',
              canRedo ? 'text-[#888] hover:bg-[#1e1e1e] hover:text-[#e6e6e6]' : 'text-[#3a3a3a] cursor-not-allowed'
            )}
            title="Redo"
          >
            <Redo2 size={16} />
          </button>
        </div>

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

        <button
          onClick={handleExport}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#888] hover:bg-[#1e1e1e] hover:text-[#ddd] transition-all duration-150"
        >
          <Download size={13} />
          JSON
        </button>

        <button
          onClick={handleDownload}
          disabled={exporting}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all duration-150',
            exporting
              ? 'text-[#666] cursor-not-allowed'
              : 'text-[#888] hover:bg-[#1e1e1e] hover:text-[#ddd]'
          )}
          title="Download full project (.zip)"
        >
          {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
          Download
        </button>

        <button
          onClick={onGenerateCode}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#888] hover:bg-[#1e1e1e] hover:text-[#ddd] transition-all duration-150"
        >
          <Code size={13} />
          Code
        </button>
        <div className="h-5 w-px bg-[#2a2a2a]" />
        <button
          onClick={() => setMode(isPreview ? 'edit' : 'preview')}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all duration-150 border',
            isPreview
              ? 'bg-[#1e1e1e] text-[#e6e6e6] border-[#2a2a2a]'
              : 'bg-[#161616] text-[#888] border-[#2a2a2a] hover:bg-[#1e1e1e] hover:text-[#ddd]'
          )}
        >
          <Play size={14} className="text-[#0055FF]" />
          {isPreview ? 'Edit' : 'Preview'}
        </button>

        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#888] hover:bg-[#1e1e1e] hover:text-[#ddd] transition-all duration-150"
          title="Invite"
        >
          <UserPlus size={13} />
          Invite
        </button>

        <button
          onClick={onPublish}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold bg-[#0055FF] text-white hover:bg-[#0044DD] transition-all duration-150 shadow-[0_1px_6px_rgba(0,85,255,0.25)]"
        >
          <Rocket size={14} />
          Publish
        </button>
      </div>
    </div>
  )
}
