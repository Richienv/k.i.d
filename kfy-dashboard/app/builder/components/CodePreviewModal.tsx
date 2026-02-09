'use client'

import { useState, useEffect, useCallback } from 'react'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { generateNextJsPage } from '@/lib/page-builder/code-generator'
import {
  X, Copy, Check, Download, FileCode, FolderArchive, Loader2,
  Search, FileCheck, Package, ShieldCheck, Sparkles, CheckCircle2,
  AlertTriangle, ChevronRight, FolderTree, Image
} from 'lucide-react'
import { cn } from '@/lib/utils'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'

interface AnalysisStep {
  id: string
  label: string
  status: 'pending' | 'done' | 'warning'
  detail?: string
}

interface AnalysisSummary {
  totalFiles: number
  componentFiles: number
  configFiles: number
  mediaAssets: number
  npmDependencies: string[]
  resolvedImports: number
  unresolvedImports: string[]
  warnings: string[]
}

interface AnalysisResult {
  steps: AnalysisStep[]
  files: { path: string; content: string }[]
  binaryFiles: { path: string; base64: string }[]
  summary: AnalysisSummary
}

type ModalPhase = 'analyzing' | 'results' | 'code'

interface CodePreviewModalProps {
  open: boolean
  onClose: () => void
}

const STEP_ICONS: Record<string, typeof Search> = {
  'scan-tree': Search,
  'match-components': Sparkles,
  'resolve-deps': FolderTree,
  'validate-imports': ShieldCheck,
  'collect-npm': Package,
  'collect-media': Image,
  'generate-files': FileCheck,
}

export function CodePreviewModal({ open, onClose }: CodePreviewModalProps) {
  const { pageData } = useEditorStore()
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState<'page' | 'project'>('page')
  const [phase, setPhase] = useState<ModalPhase>('analyzing')
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [animatedSteps, setAnimatedSteps] = useState<AnalysisStep[]>([])
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [downloading, setDownloading] = useState(false)

  const runAnalysis = useCallback(async () => {
    setPhase('analyzing')
    setError(null)
    setAnalysis(null)
    setAnimatedSteps([])
    setCurrentStepIndex(0)

    try {
      const res = await fetch('/api/builder/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageData }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setError(err.error || 'Analysis failed')
        return
      }

      const data = await res.json() as AnalysisResult
      setAnalysis(data)

      for (let i = 0; i < data.steps.length; i++) {
        await new Promise((r) => setTimeout(r, 350))
        setAnimatedSteps((prev) => [...prev, data.steps[i]])
        setCurrentStepIndex(i + 1)
      }

      await new Promise((r) => setTimeout(r, 600))
      setPhase('results')
    } catch (err: any) {
      setError(err.message || 'Analysis failed')
    }
  }, [pageData])

  useEffect(() => {
    if (open) {
      runAnalysis()
    } else {
      setPhase('analyzing')
      setAnalysis(null)
      setError(null)
      setAnimatedSteps([])
      setCurrentStepIndex(0)
      setTab('page')
    }
  }, [open, runAnalysis])

  if (!open) return null

  const pageCode = generateNextJsPage(pageData)

  const handleCopy = async () => {
    let text: string
    if (tab === 'page') {
      text = pageCode
    } else if (analysis) {
      text = analysis.files.map((f) => `// --- ${f.path} ---\n${f.content}`).join('\n\n')
    } else {
      return
    }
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

  const handleDownloadZip = async () => {
    if (!analysis) return
    setDownloading(true)
    try {
      const zip = new JSZip()
      const slug = pageData.slug || 'landing-page'
      const rootFolder = zip.folder(slug)!

      for (const file of analysis.files) {
        rootFolder.file(file.path, file.content)
      }

      if (analysis.binaryFiles) {
        for (const bf of analysis.binaryFiles) {
          rootFolder.file(bf.path, bf.base64, { base64: true })
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' })
      saveAs(blob, `${slug}.zip`)
    } catch (err: any) {
      console.error('ZIP error:', err)
      alert(`Download failed: ${err.message}`)
    } finally {
      setDownloading(false)
    }
  }

  if (phase === 'analyzing') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <style>{`
          @keyframes fadeSlideIn {
            from { opacity: 0; transform: translateY(6px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
        <div className="relative w-full max-w-lg bg-[#111111] rounded-xl shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#e6e6e6]">Analyzing Project</h2>
              <p className="text-xs text-[#555] mt-1">Scanning all files, dependencies & imports…</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-[#555] hover:text-[#e6e6e6] hover:bg-[#1e1e1e] rounded-lg transition-all duration-200"
            >
              <X size={16} />
            </button>
          </div>

          <div className="px-6 pb-6 space-y-1">
            {animatedSteps.map((step, i) => {
              const Icon = STEP_ICONS[step.id] || FileCheck
              return (
                <div
                  key={step.id}
                  className="flex items-start gap-3 py-2.5"
                  style={{
                    animation: 'fadeSlideIn 0.3s ease-out forwards',
                    animationDelay: `${i * 50}ms`,
                    opacity: 0,
                  }}
                >
                  <div className={cn(
                    'mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center',
                    step.status === 'done' ? 'bg-emerald-500/15' : 'bg-amber-500/15'
                  )}>
                    {step.status === 'done' ? (
                      <CheckCircle2 size={13} className="text-emerald-400" />
                    ) : (
                      <AlertTriangle size={12} className="text-amber-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-[#ccc]">{step.label}</p>
                    {step.detail && (
                      <p className={cn(
                        'text-[11px] mt-0.5',
                        step.status === 'warning' ? 'text-amber-400/70' : 'text-[#555]'
                      )}>{step.detail}</p>
                    )}
                  </div>
                </div>
              )
            })}

            {!error && (!analysis || currentStepIndex < (analysis?.steps.length ?? 0)) && (
              <div className="flex items-center gap-3 py-2.5">
                <div className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center bg-[#0055FF]/15">
                  <Loader2 size={13} className="text-[#0055FF] animate-spin" />
                </div>
                <p className="text-[13px] text-[#555]">Working…</p>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-3 py-3 mt-2 px-3 rounded-lg bg-red-500/10">
                <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
                <p className="text-[12px] text-red-300">{error}</p>
              </div>
            )}
          </div>

          <div className="px-6 py-4 bg-[#0d0d0d] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#0055FF] animate-pulse" />
              <span className="text-[11px] text-[#555]">
                {error ? 'Analysis failed' : 'Deep scanning project…'}
              </span>
            </div>
            {error && (
              <button
                onClick={runAnalysis}
                className="text-[11px] font-medium text-[#0055FF] hover:text-[#3377FF] transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'results' && analysis) {
    const { summary } = analysis
    const hasWarnings = summary.warnings.length > 0
    const allGood = !hasWarnings

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <div className="relative w-full max-w-xl bg-[#111111] rounded-xl shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5">
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center',
                allGood ? 'bg-emerald-500/15' : 'bg-amber-500/15'
              )}>
                {allGood ? (
                  <CheckCircle2 size={18} className="text-emerald-400" />
                ) : (
                  <AlertTriangle size={18} className="text-amber-400" />
                )}
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-[#e6e6e6]">
                  {allGood ? 'All checks passed' : 'Analysis complete'}
                </h2>
                <p className="text-xs text-[#555] mt-0.5">
                  {allGood ? 'Your project is ready to download' : `${summary.warnings.length} warning(s) found`}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-[#555] hover:text-[#e6e6e6] hover:bg-[#1e1e1e] rounded-lg transition-all duration-200"
            >
              <X size={16} />
            </button>
          </div>

          <div className="px-6 pb-4 grid grid-cols-4 gap-2.5">
            <div className="bg-[#161616] rounded-lg p-3">
              <p className="text-[20px] font-bold text-[#e6e6e6]">{summary.totalFiles}</p>
              <p className="text-[11px] text-[#555] mt-0.5">Total files</p>
            </div>
            <div className="bg-[#161616] rounded-lg p-3">
              <p className="text-[20px] font-bold text-[#e6e6e6]">{summary.componentFiles}</p>
              <p className="text-[11px] text-[#555] mt-0.5">Components</p>
            </div>
            <div className="bg-[#161616] rounded-lg p-3">
              <p className="text-[20px] font-bold text-[#e6e6e6]">{summary.mediaAssets}</p>
              <p className="text-[11px] text-[#555] mt-0.5">Media assets</p>
            </div>
            <div className="bg-[#161616] rounded-lg p-3">
              <p className="text-[20px] font-bold text-[#e6e6e6]">{summary.npmDependencies.length}</p>
              <p className="text-[11px] text-[#555] mt-0.5">NPM packages</p>
            </div>
          </div>

          <div className="px-6 pb-3">
            <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-2">Analysis steps</p>
            <div className="space-y-0.5">
              {analysis.steps.map((step) => (
                <div key={step.id} className="flex items-center gap-2.5 py-1.5">
                  {step.status === 'done' ? (
                    <CheckCircle2 size={13} className="text-emerald-400 flex-shrink-0" />
                  ) : (
                    <AlertTriangle size={12} className="text-amber-400 flex-shrink-0" />
                  )}
                  <span className="text-[12px] text-[#999] flex-1">{step.label}</span>
                  <span className={cn(
                    'text-[11px]',
                    step.status === 'warning' ? 'text-amber-400/70' : 'text-[#444]'
                  )}>{step.detail}</span>
                </div>
              ))}
            </div>
          </div>

          {summary.npmDependencies.length > 0 && (
            <div className="px-6 pb-3">
              <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-2">Dependencies detected</p>
              <div className="flex flex-wrap gap-1.5">
                {summary.npmDependencies.map((dep) => (
                  <span
                    key={dep}
                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#161616] text-[11px] text-[#888] font-mono"
                  >
                    {dep}
                  </span>
                ))}
              </div>
            </div>
          )}

          {hasWarnings && (
            <div className="px-6 pb-3">
              <p className="text-[11px] font-medium text-amber-400/70 uppercase tracking-wider mb-2">Warnings</p>
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {summary.warnings.map((w, i) => (
                  <p key={i} className="text-[11px] text-amber-400/60 font-mono">{w}</p>
                ))}
              </div>
            </div>
          )}

          <div className="px-6 pb-4">
            <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-2">
              Files included ({analysis.files.length + (analysis.binaryFiles?.length ?? 0)})
            </p>
            <div className="bg-[#0d0d0d] rounded-lg p-3 max-h-32 overflow-y-auto space-y-0.5">
              {analysis.files.map((f) => (
                <div key={f.path} className="flex items-center gap-2 py-0.5">
                  <FileCode size={11} className="text-[#444] flex-shrink-0" />
                  <span className="text-[11px] text-[#777] font-mono truncate">{f.path}</span>
                </div>
              ))}
              {(analysis.binaryFiles ?? []).map((f) => (
                <div key={f.path} className="flex items-center gap-2 py-0.5">
                  <Image size={11} className="text-[#444] flex-shrink-0" />
                  <span className="text-[11px] text-[#777] font-mono truncate">{f.path}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="px-6 py-4 bg-[#0d0d0d] flex items-center justify-between">
            <button
              onClick={() => setPhase('code')}
              className="flex items-center gap-1.5 text-[12px] font-medium text-[#666] hover:text-[#aaa] transition-colors"
            >
              <FileCode size={13} />
              View Code
              <ChevronRight size={12} />
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={runAnalysis}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-[#777] hover:bg-[#1e1e1e] hover:text-[#ccc] transition-all duration-200"
              >
                Re-analyze
              </button>
              <button
                onClick={handleDownloadZip}
                disabled={downloading}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-[13px] font-semibold bg-[#0055FF] text-white hover:bg-[#0044DD] transition-colors duration-200 disabled:opacity-60 shadow-[0_1px_8px_rgba(0,85,255,0.25)]"
              >
                {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                {downloading ? 'Downloading…' : 'Download ZIP'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[85vh] bg-[#111111] rounded-xl shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPhase('results')}
              className="p-1.5 text-[#555] hover:text-[#ccc] hover:bg-[#1e1e1e] rounded-lg transition-all duration-200"
              title="Back to summary"
            >
              <ChevronRight size={16} className="rotate-180" />
            </button>
            <div>
              <h2 className="text-[15px] font-semibold text-[#e6e6e6]">Generated Code</h2>
              <p className="text-xs text-[#555] mt-0.5">Next.js + Tailwind CSS — ready to deploy</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-[#555] hover:text-[#e6e6e6] hover:bg-[#1e1e1e] rounded-lg transition-all duration-200">
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center gap-1 px-5 pt-3">
          <button
            onClick={() => setTab('page')}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200',
              tab === 'page' ? 'bg-[#1a1a1a] text-[#e6e6e6]' : 'text-[#555] hover:text-[#a0a0a0] hover:bg-[#1a1a1a]'
            )}
          >
            <FileCode size={14} />
            Page Only
          </button>
          <button
            onClick={() => setTab('project')}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200',
              tab === 'project' ? 'bg-[#1a1a1a] text-[#e6e6e6]' : 'text-[#555] hover:text-[#a0a0a0] hover:bg-[#1a1a1a]'
            )}
          >
            <FolderArchive size={14} />
            Full Project ({analysis?.files.length ?? 0} files)
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5">
          {tab === 'page' ? (
            <pre className="text-[13px] text-[#a0a0a0] bg-[#0d0d0d] rounded-lg p-4 overflow-x-auto font-mono">
              <code>{pageCode}</code>
            </pre>
          ) : (
            <div className="space-y-4">
              {(analysis?.files ?? []).map((file) => (
                <div key={file.path} className="rounded-lg overflow-hidden">
                  <div className="px-4 py-2 bg-[#1a1a1a] text-xs font-medium text-[#4d94ff]">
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

        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-xs text-[#555]">
            {tab === 'page' ? '1 file' : `${analysis?.files.length ?? 0} files`} • Next.js 14 + Tailwind CSS
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6] transition-all duration-200"
            >
              {copied ? <Check size={14} className="text-[#22c55e]" /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            {tab === 'page' ? (
              <button
                onClick={handleDownloadPage}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium bg-[#0055FF] text-white hover:bg-[#0044DD] transition-colors duration-200"
              >
                <Download size={14} />
                Download page.tsx
              </button>
            ) : (
              <button
                onClick={handleDownloadZip}
                disabled={downloading}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium bg-[#0055FF] text-white hover:bg-[#0044DD] transition-colors duration-200 disabled:opacity-60"
              >
                {downloading ? <Loader2 size={14} className="animate-spin" /> : <FolderArchive size={14} />}
                {downloading ? 'Downloading…' : 'Download ZIP'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
