'use client'

import { useState, useEffect } from 'react'
import { componentCategories, getComponentsByCategory, componentRegistry } from '@/lib/page-builder/component-registry'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { TWENTY_FIRST_CATALOG, type TwentyFirstComponent } from '@/lib/page-builder/twenty-first-catalog'
import type { ComponentDefinition } from '@/lib/page-builder/types'
import { cn } from '@/lib/utils'
import {
  Layout, Sparkles, Grid3x3, CreditCard,
  Megaphone, Quote, FileInput, PanelTop,
  PanelBottom, Columns2, MousePointerClick, Minus,
  AlignHorizontalDistributeCenter, MessageCircle, TrendingUp,
  Blocks, BookTemplate, Search, Star, StarOff,
  ExternalLink, Plus, FolderOpen, Save, Trash2, FileJson, Terminal
} from 'lucide-react'
import { InstallComponentModal } from './InstallComponentModal'

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Layout, Sparkles, Grid3x3, CreditCard, Megaphone, Quote, FileInput,
  PanelTop, PanelBottom, Columns2, MousePointerClick, Minus,
  AlignHorizontalDistributeCenter, MessageCircle, TrendingUp,
}

type SidebarTab = 'components' | 'library' | 'templates'

// ── Installed Component type ────────────────────────────────────

interface InstalledComponent {
  id: string
  name: string
  description: string
  category: string
  author: string
  slug: string
  installCommand: string
  sourceUrl: string
  filePath: string | null
  exportName: string | null
  installedAt: string
}

// ── Component Card (click-to-add) ───────────────────────────────

function ComponentCard({ component }: { component: ComponentDefinition }) {
  const { addNode } = useEditorStore()
  const Icon = iconMap[component.icon] || Layout

  return (
    <button
      onClick={() => addNode('root', component.id)}
      className={cn(
        'group p-3 bg-[#141414] border border-[#1f1f1f] rounded-lg text-left w-full',
        'hover:bg-[#1a1a1a] hover:border-[#2a2a2a] transition-all duration-200',
        'active:scale-[0.98]'
      )}
    >
      <div className="h-12 bg-[#0d0d0d] rounded-md mb-2.5 flex items-center justify-center border border-[#1a1a1a] group-hover:border-[#2a2a2a] transition-colors">
        <Icon size={16} className="text-[#4a4a4a] group-hover:text-[#6e6e6e] transition-colors" />
      </div>
      <div className="text-[12px] font-medium text-[#c0c0c0] group-hover:text-[#e6e6e6] truncate transition-colors">{component.name}</div>
      <div className="text-[10px] text-[#4a4a4a] mt-0.5 line-clamp-1">{component.description}</div>
    </button>
  )
}

// ── Built-in Components Tab ─────────────────────────────────────

function ComponentsTab() {
  return (
    <div className="p-4 space-y-6">
      {componentCategories.map((category) => {
        const components = getComponentsByCategory(category.id)
        if (components.length === 0) return null
        const Icon = iconMap[category.icon] || Layout
        return (
          <div key={category.id}>
            <div className="flex items-center gap-2 mb-3 px-0.5">
              <Icon size={13} className="text-[#4a4a4a]" />
              <h3 className="text-[11px] font-semibold text-[#6e6e6e] uppercase tracking-[0.08em]">{category.label}</h3>
              <span className="text-[10px] text-[#3a3a3a] ml-auto">{components.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {components.map((c) => <ComponentCard key={c.id} component={c} />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── 21st.dev Library Tab ────────────────────────────────────────

function LibraryTab() {
  const [search, setSearch] = useState('')
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [installedComponents, setInstalledComponents] = useState<InstalledComponent[]>([])
  const [filter, setFilter] = useState<'installed' | 'catalog' | 'saved'>('installed')
  const [installModalOpen, setInstallModalOpen] = useState(false)
  const { addNode } = useEditorStore()

  const fetchInstalled = () => {
    fetch('/api/builder/install-component').then(r => r.json()).then(d => setInstalledComponents(d.installed || [])).catch(() => {})
  }

  useEffect(() => {
    fetch('/api/builder/components').then(r => r.json()).then(d => setSavedIds(d.saved || [])).catch(() => {})
    fetchInstalled()
  }, [])

  const toggleSave = async (id: string) => {
    const isSaved = savedIds.includes(id)
    const action = isSaved ? 'remove' : 'save'
    await fetch('/api/builder/components', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ componentId: id, action }),
    })
    setSavedIds(prev => isSaved ? prev.filter(x => x !== id) : [...prev, id])
  }

  const handleAddToCanvas = (comp: TwentyFirstComponent) => {
    if (!componentRegistry[comp.id]) {
      componentRegistry[comp.id] = {
        id: comp.id,
        name: comp.name,
        description: comp.description,
        category: comp.category as any,
        icon: 'Sparkles',
        source: '21st.dev',
        propsSchema: comp.propsSchema as any,
        defaultProps: comp.defaultProps,
        defaultStyles: {},
        isContainer: false,
        allowedParents: ['page-layout'],
      }
    }
    addNode('root', comp.id)
  }

  const handleAddInstalledToCanvas = (comp: InstalledComponent) => {
    if (!componentRegistry[comp.id]) {
      componentRegistry[comp.id] = {
        id: comp.id,
        name: comp.name,
        description: comp.description,
        category: comp.category as any,
        icon: 'Sparkles',
        source: '21st.dev',
        propsSchema: [
          { name: 'label', type: 'string', label: 'Label', default: comp.name, required: false },
          { name: 'className', type: 'string', label: 'CSS Class', default: '', required: false },
        ],
        defaultProps: { label: comp.name },
        defaultStyles: {},
        isContainer: false,
        allowedParents: ['page-layout'],
      }
    }
    // Ensure page-layout allows this child
    const pageLayout = componentRegistry['page-layout']
    if (pageLayout?.allowedChildren && !pageLayout.allowedChildren.includes(comp.id)) {
      pageLayout.allowedChildren.push(comp.id)
    }
    addNode('root', comp.id)
  }

  const handleRemoveInstalled = async (id: string) => {
    await fetch(`/api/builder/install-component?id=${id}`, { method: 'DELETE' })
    fetchInstalled()
  }

  // Filter catalog items
  let catalogItems = TWENTY_FIRST_CATALOG
  if (search) {
    const q = search.toLowerCase()
    catalogItems = catalogItems.filter(c => c.name.toLowerCase().includes(q) || c.tags.some(t => t.includes(q)))
  }
  if (filter === 'saved') {
    catalogItems = catalogItems.filter(c => savedIds.includes(c.id))
  }

  // Filter installed
  let filteredInstalled = installedComponents
  if (search) {
    const q = search.toLowerCase()
    filteredInstalled = installedComponents.filter(c => c.name.toLowerCase().includes(q) || c.category.includes(q))
  }

  const catalogCategories = [...new Set(catalogItems.map(c => c.category))]
  const installedCategories = [...new Set(filteredInstalled.map(c => c.category))]

  return (
    <div className="flex flex-col h-full">
      {/* Install button */}
      <div className="px-4 pt-4 pb-3">
        <button
          onClick={() => setInstallModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#6366f1] text-white text-[12px] font-medium rounded-lg hover:bg-[#818cf8] transition-all duration-200"
        >
          <Terminal size={14} />
          Install from 21st.dev
        </button>
      </div>

      {/* Search & Filters */}
      <div className="px-4 pb-3 space-y-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4a4a4a]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search components..."
            className="w-full pl-9 pr-3 py-2 bg-[#0d0d0d] border border-[#1f1f1f] rounded-lg text-[12px] text-[#e6e6e6] placeholder:text-[#4a4a4a] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.15)] transition-all duration-200"
          />
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setFilter('installed')}
            className={cn('flex-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-all duration-200 border',
              filter === 'installed'
                ? 'bg-[#22c55e]/10 text-[#4ade80] border-[#22c55e]/20'
                : 'text-[#4a4a4a] border-transparent hover:text-[#6e6e6e] hover:bg-[#141414]')}
          >
            Installed ({installedComponents.length})
          </button>
          <button
            onClick={() => setFilter('catalog')}
            className={cn('flex-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-all duration-200 border',
              filter === 'catalog'
                ? 'bg-[#6366f1]/10 text-[#818cf8] border-[#6366f1]/20'
                : 'text-[#4a4a4a] border-transparent hover:text-[#6e6e6e] hover:bg-[#141414]')}
          >
            Catalog ({TWENTY_FIRST_CATALOG.length})
          </button>
          <button
            onClick={() => setFilter('saved')}
            className={cn('flex-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-all duration-200 border',
              filter === 'saved'
                ? 'bg-[#f59e0b]/10 text-[#fbbf24] border-[#f59e0b]/20'
                : 'text-[#4a4a4a] border-transparent hover:text-[#6e6e6e] hover:bg-[#141414]')}
          >
            Saved ({savedIds.length})
          </button>
        </div>
      </div>

      <div className="h-px bg-[#1f1f1f] mx-4" />

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Installed components */}
        {filter === 'installed' && (
          <>
            {filteredInstalled.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#1f1f1f] flex items-center justify-center mx-auto mb-3">
                  <Terminal size={18} className="text-[#3a3a3a]" />
                </div>
                <p className="text-[12px] text-[#6e6e6e] font-medium">No components installed</p>
                <p className="text-[11px] text-[#3a3a3a] mt-1">Use the button above to install</p>
              </div>
            ) : (
              installedCategories.map(cat => (
                <div key={cat}>
                  <div className="flex items-center gap-2 mb-3 px-0.5">
                    <h3 className="text-[11px] font-semibold text-[#6e6e6e] uppercase tracking-[0.08em]">{cat}</h3>
                    <span className="text-[10px] text-[#3a3a3a] ml-auto">{filteredInstalled.filter(c => c.category === cat).length}</span>
                  </div>
                  <div className="space-y-2">
                    {filteredInstalled.filter(c => c.category === cat).map(comp => (
                      <div key={comp.id} className="group p-3 bg-[#141414] border border-[#1f1f1f] rounded-lg hover:border-[#2a2a2a] transition-all duration-200">
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] font-medium text-[#c0c0c0] truncate">{comp.name}</span>
                          {comp.filePath ? (
                            <span className="shrink-0 px-1.5 py-0.5 bg-[#22c55e]/10 text-[#4ade80] text-[9px] font-medium rounded border border-[#22c55e]/15">Ready</span>
                          ) : (
                            <span className="shrink-0 px-1.5 py-0.5 bg-[#f59e0b]/10 text-[#fbbf24] text-[9px] font-medium rounded border border-[#f59e0b]/15">No file</span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#4a4a4a] mt-1 leading-relaxed">{comp.description}</p>
                        {comp.filePath && (
                          <p className="text-[10px] text-[#3a3a3a] mt-1 font-mono truncate">{comp.filePath}</p>
                        )}
                        <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-[#1f1f1f]">
                          <button
                            onClick={() => handleAddInstalledToCanvas(comp)}
                            disabled={!comp.filePath}
                            className={cn(
                              "flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-md transition-all duration-200",
                              comp.filePath
                                ? "bg-[#6366f1] text-white hover:bg-[#818cf8]"
                                : "bg-[#1a1a1a] text-[#3a3a3a] cursor-not-allowed border border-[#1f1f1f]"
                            )}
                          >
                            <Plus size={11} />
                            Add
                          </button>
                          <a href={comp.sourceUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 text-[#3a3a3a] hover:text-[#6e6e6e] rounded transition-colors duration-200">
                            <ExternalLink size={13} />
                          </a>
                          <button onClick={() => handleRemoveInstalled(comp.id)} className="p-1.5 text-[#3a3a3a] hover:text-[#ef4444] ml-auto rounded transition-colors duration-200">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {/* Catalog / Saved */}
        {(filter === 'catalog' || filter === 'saved') && (
          <>
            {catalogItems.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#1f1f1f] flex items-center justify-center mx-auto mb-3">
                  <Sparkles size={18} className="text-[#3a3a3a]" />
                </div>
                <p className="text-[12px] text-[#6e6e6e] font-medium">{filter === 'saved' ? 'No saved components' : 'No results found'}</p>
              </div>
            ) : (
              catalogCategories.map(cat => (
                <div key={cat}>
                  <div className="flex items-center gap-2 mb-3 px-0.5">
                    <h3 className="text-[11px] font-semibold text-[#6e6e6e] uppercase tracking-[0.08em]">{cat}</h3>
                    <span className="text-[10px] text-[#3a3a3a] ml-auto">{catalogItems.filter(c => c.category === cat).length}</span>
                  </div>
                  <div className="space-y-2">
                    {catalogItems.filter(c => c.category === cat).map(comp => {
                      const isSaved = savedIds.includes(comp.id)
                      return (
                        <div key={comp.id} className="group p-3 bg-[#141414] border border-[#1f1f1f] rounded-lg hover:border-[#2a2a2a] transition-all duration-200">
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] font-medium text-[#c0c0c0] group-hover:text-[#e6e6e6] truncate transition-colors">{comp.name}</span>
                            <span className="shrink-0 px-1.5 py-0.5 bg-[#6366f1]/8 text-[#6366f1] text-[9px] font-medium rounded border border-[#6366f1]/15">21st</span>
                          </div>
                          <p className="text-[11px] text-[#4a4a4a] mt-1 leading-relaxed line-clamp-2">{comp.description}</p>
                          <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-[#1f1f1f]">
                            <button
                              onClick={() => handleAddToCanvas(comp)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#6366f1] text-white text-[11px] font-medium rounded-md hover:bg-[#818cf8] transition-all duration-200"
                            >
                              <Plus size={11} />
                              Add
                            </button>
                            <button
                              onClick={() => toggleSave(comp.id)}
                              className={cn('p-1.5 rounded transition-colors duration-200', isSaved ? 'text-[#fbbf24]' : 'text-[#3a3a3a] hover:text-[#6e6e6e]')}
                            >
                              {isSaved ? <Star size={13} /> : <StarOff size={13} />}
                            </button>
                            <a href={comp.previewUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 text-[#3a3a3a] hover:text-[#6e6e6e] rounded transition-colors duration-200">
                              <ExternalLink size={13} />
                            </a>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>

      <InstallComponentModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        onInstalled={fetchInstalled}
      />
    </div>
  )
}

// ── Templates Tab ───────────────────────────────────────────────

interface TemplateSummary {
  slug: string
  name: string
  description: string
  componentCount: number
  updatedAt: string | null
}

function TemplatesTab() {
  const [templates, setTemplates] = useState<TemplateSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const { pageData, loadPageData } = useEditorStore()

  const fetchTemplates = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/builder/templates')
      const data = await res.json()
      setTemplates(data.templates || [])
    } catch { }
    setLoading(false)
  }

  useEffect(() => { fetchTemplates() }, [])

  const handleSave = async () => {
    if (!templateName.trim()) return
    setSaving(true)
    try {
      await fetch('/api/builder/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageData, templateName: templateName.trim() }),
      })
      setTemplateName('')
      fetchTemplates()
    } catch { }
    setSaving(false)
  }

  const handleLoad = async (slug: string) => {
    try {
      const res = await fetch(`/api/builder/templates/${slug}`)
      const data = await res.json()
      if (data.pageData) loadPageData(data.pageData)
    } catch { }
  }

  const handleDelete = async (slug: string) => {
    try {
      await fetch(`/api/builder/templates/${slug}`, { method: 'DELETE' })
      fetchTemplates()
    } catch { }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Save section */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 mb-3 px-0.5">
          <Save size={13} className="text-[#4a4a4a]" />
          <h3 className="text-[11px] font-semibold text-[#6e6e6e] uppercase tracking-[0.08em]">Save Current Design</h3>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder="Template name..."
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            className="flex-1 px-3 py-2 bg-[#0d0d0d] border border-[#1f1f1f] rounded-lg text-[12px] text-[#e6e6e6] placeholder:text-[#4a4a4a] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.15)] transition-all duration-200"
          />
          <button
            onClick={handleSave}
            disabled={saving || !templateName.trim()}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#6366f1] text-white text-[11px] font-medium rounded-lg hover:bg-[#818cf8] disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
          >
            <Save size={12} />
            Save
          </button>
        </div>
        <p className="text-[10px] text-[#3a3a3a] mt-2 px-0.5">
          Saved to <code className="text-[#4a4a4a]">data/builder-templates/</code>
        </p>
      </div>

      <div className="h-px bg-[#1f1f1f] mx-4" />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-5 h-5 border-2 border-[#6366f1] border-t-transparent rounded-full" />
          </div>
        ) : templates.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#1f1f1f] flex items-center justify-center mx-auto mb-3">
              <FileJson size={18} className="text-[#3a3a3a]" />
            </div>
            <p className="text-[12px] text-[#6e6e6e] font-medium">No templates saved</p>
            <p className="text-[11px] text-[#3a3a3a] mt-1">Save your current design above</p>
          </div>
        ) : (
          <div className="space-y-2">
            {templates.map((t) => (
              <div key={t.slug} className="group p-3 bg-[#141414] border border-[#1f1f1f] rounded-lg hover:border-[#2a2a2a] transition-all duration-200">
                <div className="flex items-center gap-2">
                  <p className="text-[12px] font-medium text-[#c0c0c0] group-hover:text-[#e6e6e6] truncate transition-colors">{t.name}</p>
                </div>
                <p className="text-[11px] text-[#4a4a4a] mt-1">
                  {t.componentCount} component{t.componentCount !== 1 ? 's' : ''}
                  {t.updatedAt && <span className="text-[#3a3a3a]"> · {new Date(t.updatedAt).toLocaleDateString()}</span>}
                </p>
                <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-[#1f1f1f]">
                  <button
                    onClick={() => handleLoad(t.slug)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#6366f1] text-white text-[11px] font-medium rounded-md hover:bg-[#818cf8] transition-all duration-200"
                  >
                    <FolderOpen size={11} />
                    Load
                  </button>
                  <button onClick={() => handleDelete(t.slug)} className="p-1.5 text-[#3a3a3a] hover:text-[#ef4444] rounded transition-colors duration-200">
                    <Trash2 size={13} />
                  </button>
                  <span className="ml-auto text-[10px] text-[#3a3a3a] font-mono">{t.slug}.json</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main Sidebar ────────────────────────────────────────────────

export function ComponentSidebar() {
  const [tab, setTab] = useState<SidebarTab>('components')

  return (
    <div className="h-full flex flex-col bg-[#0f0f0f]">
      {/* Tab bar */}
      <div className="flex border-b border-[#1f1f1f] px-2 pt-1">
        <button
          onClick={() => setTab('components')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-medium transition-all duration-200 border-b-2 rounded-t-md',
            tab === 'components'
              ? 'text-[#e6e6e6] border-[#6366f1] bg-[#6366f1]/5'
              : 'text-[#4a4a4a] border-transparent hover:text-[#6e6e6e]'
          )}
        >
          <Blocks size={13} />
          Components
        </button>
        <button
          onClick={() => setTab('library')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-medium transition-all duration-200 border-b-2 rounded-t-md',
            tab === 'library'
              ? 'text-[#e6e6e6] border-[#6366f1] bg-[#6366f1]/5'
              : 'text-[#4a4a4a] border-transparent hover:text-[#6e6e6e]'
          )}
        >
          <Sparkles size={13} />
          21st.dev
        </button>
        <button
          onClick={() => setTab('templates')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-medium transition-all duration-200 border-b-2 rounded-t-md',
            tab === 'templates'
              ? 'text-[#e6e6e6] border-[#6366f1] bg-[#6366f1]/5'
              : 'text-[#4a4a4a] border-transparent hover:text-[#6e6e6e]'
          )}
        >
          <BookTemplate size={13} />
          Templates
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {tab === 'components' && <ComponentsTab />}
        {tab === 'library' && <LibraryTab />}
        {tab === 'templates' && <TemplatesTab />}
      </div>
    </div>
  )
}
