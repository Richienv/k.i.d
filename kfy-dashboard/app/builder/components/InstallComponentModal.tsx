'use client'

import { useState } from 'react'
import { X, Terminal, Tag, FileText, Check, Copy, ExternalLink, Loader2, Package } from 'lucide-react'
import { cn } from '@/lib/utils'

interface InstallComponentModalProps {
  open: boolean
  onClose: () => void
  onInstalled?: () => void
}

const CATEGORIES = [
  { id: 'hero', label: 'Hero' },
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'cta', label: 'CTA' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'form', label: 'Form' },
  { id: 'navbar', label: 'Navbar' },
  { id: 'footer', label: 'Footer' },
  { id: 'social', label: 'Social Proof' },
  { id: 'button', label: 'Button' },
  { id: 'card', label: 'Card' },
  { id: 'input', label: 'Input' },
  { id: 'modal', label: 'Modal' },
  { id: 'other', label: 'Other' },
]

export function InstallComponentModal({ open, onClose, onInstalled }: InstallComponentModalProps) {
  const [step, setStep] = useState<'input' | 'category' | 'success'>('input')
  const [installCommand, setInstallCommand] = useState('')
  const [category, setCategory] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showReplace, setShowReplace] = useState(false)
  const [installedComponent, setInstalledComponent] = useState<any>(null)
  const [depsInstalled, setDepsInstalled] = useState<string[]>([])
  const [depsErrors, setDepsErrors] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  const parseCommand = () => {
    const urlMatch = installCommand.match(/https:\/\/21st\.dev\/r\/([^\/\s]+)\/([^\/\s]+)/)
    if (!urlMatch) {
      setError('Invalid format. Paste a command like: npx shadcn@latest add https://21st.dev/r/author/component-name')
      return null
    }
    return {
      author: urlMatch[1],
      slug: urlMatch[2],
      name: urlMatch[2].split('-').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    }
  }

  const handleNext = () => {
    setError('')
    const parsed = parseCommand()
    if (parsed) {
      if (!name) setName(parsed.name)
      if (!description) setDescription(`Component by ${parsed.author}`)
      setStep('category')
    }
  }

  const handleInstall = async () => {
    if (!category) {
      setError('Please select a category')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/builder/install-component', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ installCommand, category, name, description }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 409) {
          setShowReplace(true)
          setError('')
        } else {
          setError(data.error || 'Failed to install component')
        }
        setLoading(false)
        return
      }

      setShowReplace(false)

      setInstalledComponent(data.component)
      setDepsInstalled(data.depsInstalled || [])
      setDepsErrors(data.depsErrors || [])
      setStep('success')
      onInstalled?.()
    } catch (err: any) {
      setError(err.message || 'Network error')
    }

    setLoading(false)
  }

  const handleCopyCommand = () => {
    navigator.clipboard.writeText(installCommand)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleReplace = async () => {
    if (!category) {
      setError('Please select a category')
      return
    }

    setLoading(true)
    setError('')
    setShowReplace(false)

    try {
      const res = await fetch('/api/builder/install-component', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ installCommand, category, name, description, replace: true }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to replace component')
        setLoading(false)
        return
      }

      setInstalledComponent(data.component)
      setDepsInstalled(data.depsInstalled || [])
      setDepsErrors(data.depsErrors || [])
      setStep('success')
      onInstalled?.()
    } catch (err: any) {
      setError(err.message || 'Network error')
    }

    setLoading(false)
  }

  const handleClose = () => {
    setStep('input')
    setInstallCommand('')
    setCategory('')
    setName('')
    setDescription('')
    setError('')
    setShowReplace(false)
    setInstalledComponent(null)
    setDepsInstalled([])
    setDepsErrors([])
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-xl bg-[#111111] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2">
            <Terminal size={18} className="text-[#0055FF]" />
            <h2 className="text-[15px] font-semibold text-[#e6e6e6]">Install 21st.dev Component</h2>
          </div>
          <button onClick={handleClose} className="p-1 text-[#6e6e6e] hover:text-[#e6e6e6] transition-colors duration-200">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          {step === 'input' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#a0a0a0] mb-1.5">
                  Paste the npx install command from 21st.dev
                </label>
                <input
                  type="text"
                  value={installCommand}
                  onChange={(e) => setInstallCommand(e.target.value)}
                  placeholder="npx shadcn@latest add https://21st.dev/r/author/component-name"
                  className="w-full px-3 py-2.5 bg-[#1a1a1a] rounded-lg text-[13px] text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:ring-2 focus:ring-[#0055FF]/30 transition-all duration-200 font-mono"
                />
              </div>

              <div className="flex items-start gap-2 p-3 bg-[#0055FF]/10 rounded-lg">
                <ExternalLink size={14} className="text-[#4d94ff] mt-0.5 shrink-0" />
                <p className="text-xs text-[#4d94ff]">
                  Browse components at{' '}
                  <a href="https://21st.dev" target="_blank" rel="noopener noreferrer" className="underline hover:text-[#80b3ff]">
                    21st.dev
                  </a>
                  {' '}and copy the install command
                </p>
              </div>

              {error && (
                <p className="text-xs text-[#ef4444]">{error}</p>
              )}
            </div>
          )}

          {step === 'category' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#a0a0a0] mb-1.5">Component Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#1a1a1a] rounded-lg text-[13px] text-[#e6e6e6] focus:outline-none focus:ring-2 focus:ring-[#0055FF]/30 transition-all duration-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#a0a0a0] mb-1.5">Description (optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#1a1a1a] rounded-lg text-[13px] text-[#e6e6e6] focus:outline-none focus:ring-2 focus:ring-[#0055FF]/30 transition-all duration-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#a0a0a0] mb-2">
                  <Tag size={12} className="inline mr-1" />
                  Select Category
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setCategory(cat.id)}
                      className={cn(
                        'px-2.5 py-2 rounded-lg text-[12px] font-medium transition-all duration-200',
                        category === cat.id
                          ? 'bg-[#0055FF] text-white shadow-[0_0_8px_rgba(0,85,255,0.3)]'
                          : 'bg-[#1a1a1a] text-[#a0a0a0] hover:bg-[#252525] hover:text-[#e6e6e6]'
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {showReplace && (
                <div className="p-3 bg-[#f59e0b]/10 rounded-lg border border-[#f59e0b]/20">
                  <p className="text-xs font-medium text-[#fbbf24] mb-2">This component is already installed.</p>
                  <p className="text-xs text-[#fde68a] mb-3">Would you like to replace it with a fresh install? This will re-download and overwrite the existing files.</p>
                  <button
                    onClick={handleReplace}
                    disabled={loading || !category}
                    className="flex items-center gap-2 px-3 py-1.5 bg-[#f59e0b] text-black text-[12px] font-medium rounded-lg hover:bg-[#d97706] transition-all duration-200 disabled:opacity-40"
                  >
                    {loading && <Loader2 size={12} className="animate-spin" />}
                    Replace Component
                  </button>
                </div>
              )}

              {error && (
                <p className="text-xs text-[#ef4444]">{error}</p>
              )}
            </div>
          )}

          {step === 'success' && installedComponent && (
            <div className="space-y-4">
              {installedComponent.filePath ? (
                <div className="flex items-center gap-3 p-4 bg-[#22c55e]/10 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-[#22c55e]/20 flex items-center justify-center shrink-0">
                    <Check size={20} className="text-[#4ade80]" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-[#e6e6e6]">{installedComponent.name}</p>
                    <p className="text-xs text-[#4ade80]">Installed to {installedComponent.filePath}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-4 bg-[#f59e0b]/10 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-[#f59e0b]/20 flex items-center justify-center shrink-0">
                    <Terminal size={20} className="text-[#fbbf24]" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-[#e6e6e6]">{installedComponent.name}</p>
                    <p className="text-xs text-[#fbbf24]">Auto-install couldn&apos;t detect the file. Run manually:</p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#a0a0a0] mb-1.5">
                  <FileText size={12} className="inline mr-1" />
                  Install command
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 bg-[#0d0d0d] rounded-lg text-[11px] text-[#a0a0a0] font-mono truncate">
                    {installCommand}
                  </code>
                  <button
                    onClick={handleCopyCommand}
                    className="p-2 bg-[#1a1a1a] rounded-lg text-[#6e6e6e] hover:text-[#e6e6e6] hover:bg-[#252525] transition-all duration-200"
                  >
                    {copied ? <Check size={14} className="text-[#4ade80]" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              {depsInstalled.length > 0 && (
                <div className="p-3 bg-[#0055FF]/10 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Package size={12} className="text-[#4d94ff]" />
                    <span className="text-xs font-medium text-[#4d94ff]">Dependencies auto-installed:</span>
                  </div>
                  <p className="text-xs text-[#80b3ff] font-mono">{depsInstalled.join(', ')}</p>
                </div>
              )}

              {depsErrors.length > 0 && (
                <div className="p-3 bg-[#f59e0b]/10 rounded-lg">
                  <p className="text-xs font-medium text-[#fbbf24] mb-1">Some dependencies failed to install:</p>
                  {depsErrors.map((err, i) => (
                    <p key={i} className="text-xs text-[#fde68a]">{err}</p>
                  ))}
                  <p className="text-xs text-[#fbbf24] mt-1">Run `npm install` manually if needed.</p>
                </div>
              )}

              <p className="text-xs text-[#6e6e6e]">
                {installedComponent.filePath
                  ? `Component is ready to use! Click "Done" and add it from the Installed tab.`
                  : `After running the command in your terminal, re-install to detect the file.`
                }
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4">
          {step === 'input' && (
            <>
              <button onClick={handleClose} className="px-4 py-2 text-[13px] text-[#a0a0a0] hover:text-[#e6e6e6] transition-colors duration-200">
                Cancel
              </button>
              <button
                onClick={handleNext}
                disabled={!installCommand.trim()}
                className="px-4 py-2 bg-[#0055FF] text-white text-[13px] font-medium rounded-lg hover:bg-[#0044DD] transition-colors duration-200 disabled:opacity-40"
              >
                Next
              </button>
            </>
          )}

          {step === 'category' && (
            <>
              <button onClick={() => setStep('input')} className="px-4 py-2 text-[13px] text-[#a0a0a0] hover:text-[#e6e6e6] transition-colors duration-200">
                Back
              </button>
              <button
                onClick={handleInstall}
                disabled={loading || !category}
                className="flex items-center gap-2 px-4 py-2 bg-[#0055FF] text-white text-[13px] font-medium rounded-lg hover:bg-[#0044DD] transition-all duration-200 disabled:opacity-40 shadow-[0_0_12px_rgba(0,85,255,0.15)]"
              >
                {loading && <Loader2 size={14} className="animate-spin" />}
                Install Component
              </button>
            </>
          )}

          {step === 'success' && (
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-[#0055FF] text-white text-[13px] font-medium rounded-lg hover:bg-[#0044DD] transition-colors duration-200"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
