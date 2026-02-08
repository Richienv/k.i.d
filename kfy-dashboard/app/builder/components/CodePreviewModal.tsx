'use client'

import { useState } from 'react'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { generateNextJsPage, generateFullProject } from '@/lib/page-builder/code-generator'
import { X, Copy, Check, Download, FileCode, FolderArchive } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CodePreviewModalProps {
  open: boolean
  onClose: () => void
}

export function CodePreviewModal({ open, onClose }: CodePreviewModalProps) {
  const { pageData } = useEditorStore()
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState<'page' | 'project'>('page')

  if (!open) return null

  const pageCode = generateNextJsPage(pageData)
  const projectFiles = generateFullProject(pageData)

  const handleCopy = async () => {
    const text = tab === 'page' ? pageCode : projectFiles.map(f => `// --- ${f.path} ---\n${f.content}`).join('\n\n')
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownloadPage = () => {
    const blob = new Blob([pageCode], { type: 'text/typescript' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'page.tsx'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadProject = () => {
    // Download all files as individual downloads (simple approach)
    // In production, this would create a ZIP
    projectFiles.forEach((file, i) => {
      setTimeout(() => {
        const blob = new Blob([file.content], { type: 'text/plain' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.path.replace(/\//g, '_')
        a.click()
        URL.revokeObjectURL(url)
      }, i * 200)
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[85vh] bg-[#111111] border border-[#2a2a2a] rounded-xl shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a]">
          <div>
            <h2 className="text-[15px] font-semibold text-[#e6e6e6]">Generated Code</h2>
            <p className="text-xs text-[#6e6e6e] mt-0.5">Next.js + Tailwind CSS — ready to deploy</p>
          </div>
          <button onClick={onClose} className="p-2 text-[#6e6e6e] hover:text-[#e6e6e6] hover:bg-[#252525] rounded-lg transition-all duration-200">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 pt-3">
          <button
            onClick={() => setTab('page')}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200',
              tab === 'page' ? 'bg-[#1a1a1a] text-[#e6e6e6] border border-[#2a2a2a]' : 'text-[#6e6e6e] hover:text-[#a0a0a0] hover:bg-[#1a1a1a]'
            )}
          >
            <FileCode size={14} />
            Page Only
          </button>
          <button
            onClick={() => setTab('project')}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200',
              tab === 'project' ? 'bg-[#1a1a1a] text-[#e6e6e6] border border-[#2a2a2a]' : 'text-[#6e6e6e] hover:text-[#a0a0a0] hover:bg-[#1a1a1a]'
            )}
          >
            <FolderArchive size={14} />
            Full Project ({projectFiles.length} files)
          </button>
        </div>

        {/* Code Content */}
        <div className="flex-1 overflow-auto p-5">
          {tab === 'page' ? (
            <pre className="text-[13px] text-[#a0a0a0] bg-[#0d0d0d] rounded-lg p-4 overflow-x-auto border border-[#1f1f1f] font-mono">
              <code>{pageCode}</code>
            </pre>
          ) : (
            <div className="space-y-4">
              {projectFiles.map((file) => (
                <div key={file.path} className="rounded-lg border border-[#1f1f1f] overflow-hidden">
                  <div className="px-4 py-2 bg-[#1a1a1a] text-xs font-medium text-[#818cf8] border-b border-[#1f1f1f]">
                    {file.path}
                  </div>
                  <pre className="text-[13px] text-[#a0a0a0] bg-[#0d0d0d] p-4 overflow-x-auto font-mono">
                    <code>{file.content}</code>
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-[#2a2a2a]">
          <p className="text-xs text-[#6e6e6e]">
            {tab === 'page' ? '1 file' : `${projectFiles.length} files`} • Next.js 14 + Tailwind CSS
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6] transition-all duration-200"
            >
              {copied ? <Check size={14} className="text-[#22c55e]" /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={tab === 'page' ? handleDownloadPage : handleDownloadProject}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium bg-[#6366f1] text-white hover:bg-[#818cf8] transition-colors duration-200 shadow-[0_0_12px_rgba(99,102,241,0.15)]"
            >
              <Download size={14} />
              {tab === 'page' ? 'Download page.tsx' : 'Download All Files'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
