'use client'

import { useState } from 'react'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { X, Rocket, ExternalLink, Check, Loader2, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DeployModalProps {
  open: boolean
  onClose: () => void
}

export function DeployModal({ open, onClose }: DeployModalProps) {
  const { pageData } = useEditorStore()
  const [slug, setSlug] = useState(pageData.slug || '')
  const [status, setStatus] = useState<'idle' | 'publishing' | 'success' | 'error'>('idle')
  const [publishedUrl, setPublishedUrl] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  if (!open) return null

  const slugPreview = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  const handlePublish = async () => {
    if (!slugPreview) {
      setError('Please enter a valid slug')
      return
    }

    setStatus('publishing')
    setError('')

    try {
      const res = await fetch('/api/builder/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageData: { ...pageData, slug: slugPreview },
          slug: slugPreview,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Publish failed')
        setStatus('error')
        return
      }

      setPublishedUrl(data.url)
      setStatus('success')
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
      setStatus('error')
    }
  }

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(publishedUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-[#111111] border border-[#2a2a2a] rounded-xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a]">
          <div className="flex items-center gap-2">
            <Rocket size={18} className="text-[#6366f1]" />
            <h2 className="text-[15px] font-semibold text-[#e6e6e6]">Publish Page</h2>
          </div>
          <button onClick={onClose} className="p-2 text-[#6e6e6e] hover:text-[#e6e6e6] hover:bg-[#252525] rounded-lg transition-all duration-200">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5">
          {status === 'success' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-[#22c55e]/10 border border-[#22c55e]/20 rounded-lg">
                <Check size={20} className="text-[#4ade80] shrink-0" />
                <div>
                  <p className="text-[13px] font-medium text-[#4ade80]">Published successfully!</p>
                  <p className="text-xs text-[#86efac]/70 mt-0.5">Your page is now live</p>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#a0a0a0] mb-1.5">Page URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={publishedUrl}
                    readOnly
                    className="flex-1 px-3 py-2 bg-[#0d0d0d] border border-[#2a2a2a] rounded text-[13px] text-[#e6e6e6] font-mono"
                  />
                  <button
                    onClick={handleCopyUrl}
                    className="p-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded hover:bg-[#252525] hover:border-[#3a3a3a] transition-all duration-200"
                  >
                    {copied ? <Check size={16} className="text-[#4ade80]" /> : <Copy size={16} className="text-[#6e6e6e]" />}
                  </button>
                  <a
                    href={publishedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded hover:bg-[#252525] hover:border-[#3a3a3a] transition-all duration-200"
                  >
                    <ExternalLink size={16} className="text-[#6e6e6e]" />
                  </a>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full px-4 py-2.5 rounded-lg text-[13px] font-medium bg-[#1a1a1a] text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6] border border-[#2a2a2a] hover:border-[#3a3a3a] transition-all duration-200"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs text-[#a0a0a0] mb-1.5">Page Name</label>
                <input
                  type="text"
                  value={pageData.name}
                  readOnly
                  className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-[13px] text-[#6e6e6e]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#a0a0a0] mb-1.5">URL Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="my-landing-page"
                  className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#2a2a2a] rounded text-[13px] text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
                />
                {slugPreview && (
                  <p className="mt-1.5 text-xs text-[#6e6e6e]">
                    → /p/{slugPreview}
                  </p>
                )}
              </div>

              <div className="text-xs text-[#6e6e6e] p-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg">
                <p className="font-medium text-[#a0a0a0] mb-1">What happens:</p>
                <ul className="space-y-1">
                  <li>• Your page design is saved and published</li>
                  <li>• It becomes accessible at the URL above</li>
                  <li>• You can update it by publishing again with the same slug</li>
                </ul>
              </div>

              {error && (
                <p className="text-xs text-[#ef4444] bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-3">
                <button
                  onClick={handlePublish}
                  disabled={status === 'publishing' || !slugPreview}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-200',
                    status === 'publishing' || !slugPreview
                      ? 'bg-[#252525] text-[#6e6e6e] cursor-not-allowed'
                      : 'bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white hover:from-[#818cf8] hover:to-[#a78bfa] shadow-[0_0_12px_rgba(99,102,241,0.15)]'
                  )}
                >
                  {status === 'publishing' ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <Rocket size={14} />
                      Publish
                    </>
                  )}
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg text-[13px] font-medium text-[#a0a0a0] hover:text-[#e6e6e6] hover:bg-[#252525] transition-colors duration-200"
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
