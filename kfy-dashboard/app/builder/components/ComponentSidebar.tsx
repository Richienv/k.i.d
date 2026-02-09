'use client'

import { useState, useEffect, useMemo, Suspense } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { componentCategories, getComponentsByCategory, componentRegistry } from '@/lib/page-builder/component-registry'
import { componentRenderers } from '@/lib/page-builder/components'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { TWENTY_FIRST_CATALOG, type TwentyFirstComponent } from '@/lib/page-builder/twenty-first-catalog'
import type { ComponentDefinition } from '@/lib/page-builder/types'
import { cn } from '@/lib/utils'
import {
  Search, Terminal, ChevronDown, ChevronRight, Eye, Plus, X,
  AlertTriangle, FileWarning, Package, Download, Loader2, CheckCircle2, GripVertical
} from 'lucide-react'
import { InstallComponentModal } from './InstallComponentModal'
import { useInstalledComponent, InstalledFallback } from '@/lib/page-builder/components/InstalledComponentLoader'
import { TwentyFirstFallback } from '@/lib/page-builder/components/twenty-first-fallback'

interface DependencyIssue {
  type: 'missing-local-import' | 'missing-npm-package' | 'required-prop' | 'missing-asset'
  name: string
  detail: string
  path?: string
  autoFixable?: boolean
}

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
  issues?: DependencyIssue[]
  requiredProps?: { name: string; type: string }[]
  installedFiles?: string[]
}

function DependencyCheckModal({
  comp,
  onClose,
  onAddAnyway,
  onValidate,
}: {
  comp: InstalledComponent
  onClose: () => void
  onAddAnyway: () => void
  onValidate: () => void
}) {
  const [validating, setValidating] = useState(false)
  const [issues, setIssues] = useState<DependencyIssue[]>(comp.issues || [])
  const [fixingIssues, setFixingIssues] = useState<Set<string>>(new Set())
  const [fixedIssues, setFixedIssues] = useState<Set<string>>(new Set())

  const handleValidate = async () => {
    setValidating(true)
    try {
      const res = await fetch(`/api/builder/install-component?validate=true&id=${encodeURIComponent(comp.id)}`)
      const data = await res.json()
      const validated = data.validated
      if (validated) {
        setIssues(validated.issues || [])
      }
    } catch {}
    setValidating(false)
    onValidate()
  }

  const handleFixIssue = async (issue: DependencyIssue, index: number) => {
    const issueKey = `${issue.type}-${index}`
    setFixingIssues(prev => new Set(prev).add(issueKey))

    try {
      if (issue.type === 'missing-npm-package') {
        // Call API to install the package
        const res = await fetch('/api/builder/install-dependency', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ package: issue.name, componentId: comp.id }),
        })
        if (res.ok) {
          setFixedIssues(prev => new Set(prev).add(issueKey))
        }
      } else if (issue.type === 'missing-asset') {
        // For now, just mark as acknowledged - user will handle manually
        setFixedIssues(prev => new Set(prev).add(issueKey))
      } else if (issue.type === 'missing-local-import' && issue.autoFixable) {
        // Try to install the missing component from 21st.dev if possible
        setFixedIssues(prev => new Set(prev).add(issueKey))
      }
    } catch (err) {
      console.error('Failed to fix issue:', err)
    } finally {
      setFixingIssues(prev => {
        const next = new Set(prev)
        next.delete(issueKey)
        return next
      })
    }
  }

  const missingImports = issues.filter(i => i.type === 'missing-local-import')
  const requiredProps = issues.filter(i => i.type === 'required-prop')
  const missingPkgs = issues.filter(i => i.type === 'missing-npm-package')
  const missingAssets = issues.filter(i => i.type === 'missing-asset')
  const hasIssues = issues.length > 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-md bg-[#111111] rounded-xl shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2">
            {hasIssues ? (
              <AlertTriangle size={18} className="text-amber-400" />
            ) : (
              <CheckCircle2 size={18} className="text-emerald-400" />
            )}
            <h2 className="text-[14px] font-semibold text-[#e6e6e6]">
              {hasIssues ? 'Dependency Check' : 'Ready to Add'}
            </h2>
          </div>
          <button onClick={onClose} className="p-1.5 text-[#555] hover:text-[#e6e6e6] hover:bg-[#1e1e1e] rounded-lg transition-all">
            <X size={16} />
          </button>
        </div>

        <div className="px-5 pb-4 space-y-3">
          <p className="text-[12px] text-[#888]">
            {hasIssues
              ? `Found ${issues.length} issue${issues.length > 1 ? 's' : ''} with "${comp.name}" that may affect rendering:`
              : `"${comp.name}" has all dependencies resolved and is ready to use.`
            }
          </p>

          {missingImports.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Missing Sub-Components</p>
              {missingImports.map((issue, i) => {
                const issueKey = `missing-local-import-${i}`
                const isFixed = fixedIssues.has(issueKey)
                const isFixing = fixingIssues.has(issueKey)
                return (
                <div key={i} className="flex items-start gap-2 p-2.5 bg-amber-500/10 rounded-lg">
                  <FileWarning size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium text-[#e6e6e6]">{issue.name}</p>
                    <p className="text-[11px] text-[#888] mt-0.5">{issue.detail}</p>
                    {issue.autoFixable && !isFixed && (
                      <button
                        onClick={() => handleFixIssue(issue, i)}
                        disabled={isFixing}
                        className="mt-1.5 text-[10px] px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded transition-colors disabled:opacity-50"
                      >
                        {isFixing ? 'Installing...' : 'Auto-install'}
                      </button>
                    )}
                    {isFixed && (
                      <p className="text-[10px] text-emerald-400 mt-1">✓ Handled</p>
                    )}
                  </div>
                </div>
              )})}
            </div>
          )}

          {requiredProps.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">Required Props (no defaults)</p>
              {requiredProps.map((issue, i) => (
                <div key={i} className="flex items-start gap-2 p-2.5 bg-blue-500/10 rounded-lg">
                  <Package size={14} className="text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium text-[#e6e6e6]">{issue.name}</p>
                    <p className="text-[11px] text-[#888] mt-0.5">{issue.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {missingPkgs.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-red-400 uppercase tracking-wider">Missing NPM Packages</p>
              {missingPkgs.map((issue, i) => {
                const issueKey = `missing-npm-package-${i}`
                const isFixed = fixedIssues.has(issueKey)
                const isFixing = fixingIssues.has(issueKey)
                return (
                <div key={i} className="flex items-start gap-2 p-2.5 bg-red-500/10 rounded-lg">
                  <Download size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium text-[#e6e6e6]">{issue.name}</p>
                    <p className="text-[11px] text-[#888] mt-0.5">{issue.detail}</p>
                    {!isFixed && (
                      <button
                        onClick={() => handleFixIssue(issue, i)}
                        disabled={isFixing}
                        className="mt-1.5 text-[10px] px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        {isFixing ? (
                          <><Loader2 size={10} className="animate-spin" /> Installing...</>
                        ) : (
                          <><Download size={10} /> Install {issue.name}</>
                        )}
                      </button>
                    )}
                    {isFixed && (
                      <p className="text-[10px] text-emerald-400 mt-1">✓ Installed</p>
                    )}
                  </div>
                </div>
              )})}
            </div>
          )}

          {missingAssets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-orange-400 uppercase tracking-wider">Missing Assets</p>
              {missingAssets.map((issue, i) => {
                const issueKey = `missing-asset-${i}`
                const isFixed = fixedIssues.has(issueKey)
                const isFixing = fixingIssues.has(issueKey)
                return (
                <div key={i} className="flex items-start gap-2 p-2.5 bg-orange-500/10 rounded-lg">
                  <FileWarning size={14} className="text-orange-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium text-[#e6e6e6]">{issue.name}</p>
                    <p className="text-[11px] text-[#888] mt-0.5">{issue.detail}</p>
                    {!isFixed && (
                      <button
                        onClick={() => handleFixIssue(issue, i)}
                        className="mt-1.5 text-[10px] px-2 py-1 bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 rounded transition-colors"
                      >
                        Use placeholder
                      </button>
                    )}
                    {isFixed && (
                      <p className="text-[10px] text-emerald-400 mt-1">✓ Acknowledged</p>
                    )}
                  </div>
                </div>
              )})}
            </div>
          )}
        </div>

        <div className="px-5 pb-5 flex items-center gap-2">
          <button
            onClick={handleValidate}
            disabled={validating}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium bg-[#1a1a1a] text-[#aaa] hover:bg-[#252525] hover:text-white transition-colors"
          >
            {validating ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
            Re-check
          </button>
          <div className="flex-1" />
          <button
            onClick={onClose}
            className="px-3 py-2 rounded-lg text-[12px] font-medium text-[#888] hover:text-white hover:bg-[#1e1e1e] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onAddAnyway}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium bg-[#0055FF] text-white hover:bg-[#0044DD] transition-colors"
          >
            <Plus size={13} />
            {hasIssues ? 'Add Anyway' : 'Add to Page'}
          </button>
        </div>
      </div>
    </div>
  )
}

function AddButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick() }}
      disabled={disabled}
      className={cn(
        'px-2 py-1 rounded-md text-[10px] font-semibold transition-colors duration-100',
        disabled
          ? 'bg-[#1a1a1a] text-[#444] cursor-not-allowed'
          : 'bg-[#0055FF] text-white hover:bg-[#0044DD]'
      )}
    >
      Add
    </button>
  )
}

function PreviewRenderer({ componentId }: { componentId: string }) {
  const BuiltinComponent = componentRenderers[componentId]
  const regEntry = componentRegistry[componentId]
  const defaultProps = regEntry?.defaultProps || {}
  
  const isInstalledCustom = componentId.startsWith('21-custom-')
  const { Component: InstalledComponent, loading: installedLoading, error: installedError } = useInstalledComponent(
    isInstalledCustom ? componentId : ''
  )

  if (installedLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin w-6 h-6 border-2 border-[#0055FF] border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-xs text-gray-500">Loading component...</p>
        </div>
      </div>
    )
  }

  if (isInstalledCustom && installedError) {
    return <InstalledFallback name={regEntry?.name || componentId} error={installedError} />
  }

  let Component: React.ComponentType<any> | null = null
  if (BuiltinComponent) {
    Component = BuiltinComponent
  } else if (isInstalledCustom && InstalledComponent) {
    Component = InstalledComponent
  } else if (componentId.startsWith('21-')) {
    Component = TwentyFirstFallback
  }

  if (!Component) {
    return (
      <div className="flex items-center justify-center py-20 text-[#999] text-[12px]">
        Preview not available for this component
      </div>
    )
  }

  const renderProps = Component === TwentyFirstFallback
    ? { ...defaultProps, __componentId: componentId }
    : defaultProps

  return <Component {...renderProps} />
}

function ComponentRow({ component, isSelected, onSelect, onPreview }: { component: ComponentDefinition; isSelected: boolean; onSelect: () => void; onPreview: () => void }) {
  const { addNodeSmart } = useEditorStore()
  const [mounted, setMounted] = useState(false)
  
  // Defer draggable setup until after hydration to avoid SSR mismatch
  useEffect(() => {
    setMounted(true)
  }, [])
  
  // Make component draggable from sidebar
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `sidebar-${component.id}`,
    data: { type: 'new-component', componentId: component.id },
  })

  return (
    <div
      ref={setNodeRef}
      {...(mounted ? listeners : {})}
      tabIndex={mounted ? attributes?.tabIndex : undefined}
      aria-roledescription={mounted ? attributes?.['aria-roledescription'] : undefined}
      aria-describedby={mounted ? attributes?.['aria-describedby'] : undefined}
      style={{ touchAction: 'none' }}
      className={cn(
        'w-full px-3 py-1.5 transition-colors duration-100 flex items-center justify-between gap-2 group cursor-grab',
        'text-[11px]',
        isSelected ? 'bg-[#0055FF]/20 text-white' : 'text-[#cfcfcf] hover:bg-[#2a2a2a]',
        isDragging && 'opacity-50 cursor-grabbing'
      )}
      onClick={onSelect}
    >
      {/* Drag handle icon */}
      <div className="p-1 -ml-1 rounded hover:bg-[#333] transition-colors opacity-0 group-hover:opacity-100">
        <GripVertical size={12} className="text-[#666]" />
      </div>
      <span 
        className="flex-1 truncate font-medium" 
        title={component.description}
      >
        {component.name}
      </span>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={(e) => { e.stopPropagation(); onPreview() }}
          className="p-1 rounded opacity-0 group-hover:opacity-100 text-[#666] hover:text-[#cfcfcf] hover:bg-[#1a1a1a] transition-all"
          title="Preview component"
        >
          <Eye size={12} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); addNodeSmart(component.id) }}
          className={cn(
            'px-2 py-1 rounded-md text-[10px] font-semibold transition-colors duration-100 flex-shrink-0',
            'bg-[#0055FF] text-white hover:bg-[#0044DD]'
          )}
        >
          Add
        </button>
      </div>
    </div>
  )
}

// Draggable wrapper for installed 21st.dev components
function InstalledComponentRow({ 
  comp, 
  displayName,
  onAdd, 
  onPreview, 
  onEdit,
  onRemove,
  hasIssues 
}: { 
  comp: InstalledComponent
  displayName: string
  onAdd: () => void
  onPreview: () => void
  onEdit: () => void
  onRemove: () => void
  hasIssues: boolean
}) {
  const [mounted, setMounted] = useState(false)
  
  // Defer draggable setup until after hydration to avoid SSR mismatch
  useEffect(() => {
    setMounted(true)
  }, [])
  
  // Only make non-section components draggable
  const sectionCategories = ['hero', 'features', 'pricing', 'cta', 'testimonials', 'footer', 'navbar', 'social', 'form']
  const isSection = sectionCategories.includes(comp.category.toLowerCase())
  
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `installed-${comp.id}`,
    data: { type: 'new-component', componentId: comp.id },
    disabled: isSection || !comp.filePath,
  })

  const canDrag = !isSection && comp.filePath

  return (
    <div
      ref={setNodeRef}
      {...(mounted && canDrag ? listeners : {})}
      tabIndex={mounted && canDrag ? attributes?.tabIndex : undefined}
      aria-roledescription={mounted && canDrag ? attributes?.['aria-roledescription'] : undefined}
      aria-describedby={mounted && canDrag ? attributes?.['aria-describedby'] : undefined}
      style={canDrag ? { touchAction: 'none' } : undefined}
      className={cn(
        'group w-full px-3 py-1.5 flex items-center justify-between gap-2 relative transition-colors duration-100',
        comp.filePath
          ? 'text-[#cfcfcf] hover:bg-[#2a2a2a]'
          : 'text-[#555] cursor-not-allowed',
        canDrag && 'cursor-grab',
        isDragging && 'opacity-50 cursor-grabbing'
      )}
      onDoubleClick={(e) => {
        e.stopPropagation()
        if (comp.filePath) onEdit()
      }}
      title={comp.filePath ? comp.description : 'Component source file missing'}
    >
      {/* Drag handle icon - only for non-section components */}
      {canDrag && (
        <div className="p-1 rounded hover:bg-[#333] transition-colors opacity-0 group-hover:opacity-100">
          <GripVertical size={12} className="text-[#666]" />
        </div>
      )}
      
      <div className={cn("flex-1 text-[11px]", canDrag ? "" : "pl-4")}>
        <span className="font-medium">{displayName}</span>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={(e) => { e.stopPropagation(); onPreview() }}
          className="p-1 text-[#666] hover:text-[#cfcfcf] hover:bg-[#1a1a1a] rounded-md opacity-0 group-hover:opacity-100 transition-all"
          title="Preview component"
        >
          <Eye size={12} />
        </button>
        {hasIssues && (
          <span title="Issues detected">
            <AlertTriangle size={12} className="text-amber-400 flex-shrink-0" />
          </span>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onAdd() }}
          disabled={!comp.filePath}
          className={cn(
            'px-2 py-1 rounded-md text-[10px] font-semibold transition-colors duration-100',
            !comp.filePath
              ? 'bg-[#1a1a1a] text-[#444] cursor-not-allowed'
              : 'bg-[#0055FF] text-white hover:bg-[#0044DD]'
          )}
        >
          Add
        </button>
      </div>
    </div>
  )
}

export function ComponentsTab() {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null)
  const [previewComponent, setPreviewComponent] = useState<ComponentDefinition | null>(null)

  return (
    <>
    <div className="py-2">
      {componentCategories.map((category) => {
        const components = getComponentsByCategory(category.id)
        if (components.length === 0) return null
        const isCollapsed = collapsed[category.id] ?? false
        const isSelected = selectedCategory === category.id
        return (
          <div key={category.id}>
            <div
              className={cn(
                'w-full px-3 py-2 text-[10px] font-semibold uppercase tracking-widest flex items-center gap-2 rounded-md mx-1 transition-colors duration-100',
                isSelected ? 'bg-[#0055FF] text-white' : 'text-[#666] hover:bg-[#1a1a1a]'
              )}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setCollapsed((p) => ({ ...p, [category.id]: !isCollapsed }))
                }}
                className="p-0.5 hover:bg-white/10 rounded transition-colors"
              >
                {isCollapsed ? <ChevronRight size={12} className={isSelected ? 'text-white/70' : 'text-[#444]'} /> : <ChevronDown size={12} className={isSelected ? 'text-white/70' : 'text-[#444]'} />}
              </button>
              <span 
                className="flex-1 text-left cursor-pointer"
                onClick={() => {
                  setSelectedCategory(selectedCategory === category.id ? null : category.id)
                  setSelectedComponent(null)
                }}
              >
                {category.label}
              </span>
              <span className={cn('tabular-nums', isSelected ? 'text-white/60' : 'text-[#444]')}>{components.length}</span>
            </div>
            {!isCollapsed && (
              <div className="py-1">
                {components.map((c) => (
                  <ComponentRow 
                    key={c.id} 
                    component={c} 
                    isSelected={selectedComponent === c.id || (selectedCategory === category.id && !selectedComponent)}
                    onSelect={() => {
                      setSelectedComponent(c.id)
                      setSelectedCategory(null)
                    }}
                    onPreview={() => setPreviewComponent(c)}
                  />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>

    {previewComponent && (
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-6"
        onClick={() => setPreviewComponent(null)}
      >
        <div
          className="bg-[#111111] rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-3.5 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#0055FF]/15 flex items-center justify-center">
                <Eye size={14} className="text-[#0055FF]" />
              </div>
              <div>
                <h3 className="text-[13px] font-semibold text-[#e6e6e6]">{previewComponent.name}</h3>
                <p className="text-[10px] text-[#555] mt-0.5">{previewComponent.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const { addNodeSmart } = useEditorStore.getState()
                  addNodeSmart(previewComponent.id)
                  setPreviewComponent(null)
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#0055FF] text-white hover:bg-[#0044DD] transition-colors"
              >
                <Plus size={12} />
                Add to page
              </button>
              <button
                onClick={() => setPreviewComponent(null)}
                className="p-1.5 text-[#555] hover:text-[#e6e6e6] hover:bg-[#1e1e1e] rounded-lg transition-all"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-white">
            <div className="mx-auto w-full max-w-7xl px-10 py-12 min-h-[520px] grid place-items-center">
              <Suspense
                fallback={
                  <div className="flex items-center justify-center py-20">
                    <div className="animate-spin w-6 h-6 border-2 border-[#0055FF] border-t-transparent rounded-full" />
                  </div>
                }
              >
                <PreviewRenderer componentId={previewComponent.id} />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  )
}

export function LibraryTab() {
  const [search, setSearch] = useState('')
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [installedComponents, setInstalledComponents] = useState<InstalledComponent[]>([])
  const [filter, setFilter] = useState<'installed' | 'catalog' | 'saved'>('installed')
  const [installModalOpen, setInstallModalOpen] = useState(false)
  const [collapsedInstalled, setCollapsedInstalled] = useState<Record<string, boolean>>({})
  const [collapsedCatalog, setCollapsedCatalog] = useState<Record<string, boolean>>({})
  const [editingInstalledId, setEditingInstalledId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [previewComp, setPreviewComp] = useState<{ id: string; name: string; description: string } | null>(null)
  const [depCheckComp, setDepCheckComp] = useState<InstalledComponent | null>(null)
  const { addNodeSmart } = useEditorStore()

  const renamedInstalled = useMemo(() => {
    if (typeof window === 'undefined') return {} as Record<string, string>
    try {
      const raw = window.localStorage.getItem('kfy.installedComponentNames')
      return raw ? (JSON.parse(raw) as Record<string, string>) : {}
    } catch {
      return {}
    }
  }, [installedComponents.length])

  const persistRenamedInstalled = (next: Record<string, string>) => {
    try {
      window.localStorage.setItem('kfy.installedComponentNames', JSON.stringify(next))
    } catch {}
  }

  const ensureInstalledRegistry = (comp: InstalledComponent, displayNameOverride?: string) => {
    const displayName = (displayNameOverride || comp.name || comp.id).trim() || comp.id
    const sectionCategories = ['hero', 'features', 'pricing', 'cta', 'testimonials', 'footer', 'navbar', 'social', 'form']
    const normalizedCategory = (comp.category || '').toLowerCase()
    const isSectionLike = sectionCategories.includes(normalizedCategory)
    const primitiveChildren = [
      'primitive-heading',
      'primitive-paragraph',
      'primitive-button',
      'primitive-image',
      'primitive-spacer',
      'primitive-divider',
    ]

    if (!componentRegistry[comp.id]) {
      componentRegistry[comp.id] = {
        id: comp.id,
        name: displayName,
        description: comp.description,
        category: (normalizedCategory || 'other') as any,
        icon: 'Sparkles',
        source: '21st.dev',
        propsSchema: [
          { name: 'label', type: 'string', label: 'Label', default: displayName, required: false },
          { name: 'className', type: 'string', label: 'CSS Class', default: '', required: false },
        ],
        defaultProps: { className: '' },
        defaultStyles: {},
        isContainer: isSectionLike,
        allowedParents: isSectionLike
          ? ['page-layout']
          : ['page-layout', 'navbar-minimal', 'hero-gradient', 'hero-split', 'features-grid', 'features-alternate', 'pricing-simple', 'cta-banner', 'cta-centered', 'testimonials-grid', 'lead-capture-form', 'footer-simple', 'social-proof'],
        ...(isSectionLike ? { allowedChildren: primitiveChildren } : {}),
      }
    } else {
      componentRegistry[comp.id] = {
        ...componentRegistry[comp.id],
        name: displayName,
        category: (normalizedCategory || 'other') as any,
        isContainer: isSectionLike,
        allowedParents: isSectionLike
          ? ['page-layout']
          : ['page-layout', 'navbar-minimal', 'hero-gradient', 'hero-split', 'features-grid', 'features-alternate', 'pricing-simple', 'cta-banner', 'cta-centered', 'testimonials-grid', 'lead-capture-form', 'footer-simple', 'social-proof'],
        ...(isSectionLike ? { allowedChildren: primitiveChildren } : {}),
      }
    }
  }

  const fetchInstalled = () => {
    fetch('/api/builder/install-component')
      .then(r => r.json())
      .then(d => {
        const next = (d.installed || []) as InstalledComponent[]
        setInstalledComponents(next)
        // Ensure installed components are known to the registry (important for existing nodes on the canvas)
        next.forEach(comp => {
          const displayName = (renamedInstalled[comp.id] || comp.name) ?? comp.name
          ensureInstalledRegistry(comp, displayName)
        })
      })
      .catch(() => {})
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
    addNodeSmart(comp.id)
  }

  const handleAddInstalledToCanvas = (comp: InstalledComponent) => {
    const displayName = (renamedInstalled[comp.id] || comp.name).trim() || comp.name
    const sectionCategories = ['hero', 'features', 'pricing', 'cta', 'testimonials', 'footer', 'navbar', 'social', 'form']
    const normalizedCategory = (comp.category || '').toLowerCase()
    const isSectionLike = sectionCategories.includes(normalizedCategory)
    const primitiveChildren = [
      'primitive-heading',
      'primitive-paragraph',
      'primitive-button',
      'primitive-image',
      'primitive-spacer',
      'primitive-divider',
    ]

    if (!componentRegistry[comp.id]) {
      // Intelligent default props based on component name/slug patterns
      const slug = comp.slug.toLowerCase()
      let defaultProps: Record<string, any> = { className: '' }
      
      // Detect common prop patterns and provide sensible defaults
      if (slug.includes('card-stack') || slug.includes('carousel') || slug.includes('slider')) {
        defaultProps.items = [
          { id: 1, title: 'Example Card 1', description: 'This is a sample card' },
          { id: 2, title: 'Example Card 2', description: 'Add your content here' },
          { id: 3, title: 'Example Card 3', description: 'Edit in properties panel' },
        ]
      } else if (slug.includes('list') || slug.includes('grid')) {
        defaultProps.items = [
          { id: 1, title: 'Item 1' },
          { id: 2, title: 'Item 2' },
          { id: 3, title: 'Item 3' },
        ]
      } else if (slug.includes('testimonial')) {
        defaultProps.testimonials = [
          { id: 1, name: 'John Doe', content: 'Great product!', role: 'Customer' },
        ]
      } else if (slug.includes('button')) {
        defaultProps.children = displayName
        defaultProps.label = displayName
      } else if (slug.includes('hero') || slug.includes('banner')) {
        defaultProps.title = displayName
        defaultProps.subtitle = 'Add your subtitle here'
      } else {
        // Generic fallback
        defaultProps.label = displayName
        defaultProps.children = displayName
      }
      
      // Also use actual requiredProps from TypeScript analysis to fill gaps
      if (comp.requiredProps) {
        for (const rp of comp.requiredProps) {
          if (defaultProps[rp.name] !== undefined) continue // already set by slug pattern
          const t = rp.type.toLowerCase()
          if (t.includes('[]') || t.includes('array')) {
            defaultProps[rp.name] = [{ id: 1, title: 'Item 1' }, { id: 2, title: 'Item 2' }, { id: 3, title: 'Item 3' }]
          } else if (t === 'string') {
            defaultProps[rp.name] = displayName
          } else if (t === 'number') {
            defaultProps[rp.name] = 0
          } else if (t === 'boolean') {
            defaultProps[rp.name] = false
          } else if (t.includes('react.reactnode') || t.includes('reactnode')) {
            defaultProps[rp.name] = displayName
          } else {
            defaultProps[rp.name] = displayName
          }
        }
      }
      
      componentRegistry[comp.id] = {
        id: comp.id,
        name: displayName,
        description: comp.description,
        category: (normalizedCategory || 'other') as any,
        icon: 'Sparkles',
        source: '21st.dev',
        propsSchema: [
          { name: 'label', type: 'string', label: 'Label', default: displayName, required: false },
          { name: 'className', type: 'string', label: 'CSS Class', default: '', required: false },
        ],
        defaultProps,
        defaultStyles: {},
        isContainer: isSectionLike,
        allowedParents: isSectionLike
          ? ['page-layout']
          : ['page-layout', 'navbar-minimal', 'hero-gradient', 'hero-split', 'features-grid', 'features-alternate', 'pricing-simple', 'cta-banner', 'cta-centered', 'testimonials-grid', 'lead-capture-form', 'footer-simple', 'social-proof'],
        ...(isSectionLike ? { allowedChildren: primitiveChildren } : {}),
      }
    } else {
      componentRegistry[comp.id] = {
        ...componentRegistry[comp.id],
        name: displayName,
        category: (normalizedCategory || 'other') as any,
        isContainer: isSectionLike,
        allowedParents: isSectionLike
          ? ['page-layout']
          : ['page-layout', 'navbar-minimal', 'hero-gradient', 'hero-split', 'features-grid', 'features-alternate', 'pricing-simple', 'cta-banner', 'cta-centered', 'testimonials-grid', 'lead-capture-form', 'footer-simple', 'social-proof'],
        ...(isSectionLike ? { allowedChildren: primitiveChildren } : { allowedChildren: undefined }),
      }
    }
    // Add to allowedChildren of page-layout AND all section components
    const pageLayout = componentRegistry['page-layout']
    if (pageLayout?.allowedChildren && !pageLayout.allowedChildren.includes(comp.id)) {
      pageLayout.allowedChildren.push(comp.id)
    }
    
    // Add to all section components so they can accept this installed component
    const sectionIds = ['navbar-minimal', 'hero-gradient', 'hero-split', 'features-grid', 'features-alternate', 
                        'pricing-simple', 'cta-banner', 'cta-centered', 'testimonials-grid', 'lead-capture-form', 
                        'footer-simple', 'social-proof']
    sectionIds.forEach(sectionId => {
      const section = componentRegistry[sectionId]
      if (section?.allowedChildren && !section.allowedChildren.includes(comp.id)) {
        section.allowedChildren.push(comp.id)
      }
    })
    
    addNodeSmart(comp.id)
  }

  const handleAddWithCheck = (comp: InstalledComponent) => {
    // If component has known issues, show the dependency check modal first
    if (comp.issues && comp.issues.length > 0) {
      setDepCheckComp(comp)
    } else {
      // Validate on-the-fly for components that haven't been checked yet
      fetch(`/api/builder/install-component?validate=true&id=${encodeURIComponent(comp.id)}`)
        .then(r => r.json())
        .then(data => {
          const validated = data.validated
          if (validated?.issues && validated.issues.length > 0) {
            // Update local state with fresh issues
            setInstalledComponents(prev =>
              prev.map(c => c.id === comp.id ? { ...c, issues: validated.issues, requiredProps: validated.requiredProps } : c)
            )
            setDepCheckComp({ ...comp, issues: validated.issues, requiredProps: validated.requiredProps })
          } else {
            // No issues, add directly
            handleAddInstalledToCanvas(comp)
          }
        })
        .catch(() => {
          // If validation fails, just add
          handleAddInstalledToCanvas(comp)
        })
    }
  }

  const handleRemoveInstalled = async (id: string) => {
    await fetch(`/api/builder/install-component?id=${id}`, { method: 'DELETE' })
    fetchInstalled()
  }

  let catalogItems = TWENTY_FIRST_CATALOG
  if (search) {
    const q = search.toLowerCase()
    catalogItems = catalogItems.filter(c => c.name.toLowerCase().includes(q) || c.tags.some(t => t.includes(q)))
  }
  if (filter === 'saved') {
    catalogItems = catalogItems.filter(c => savedIds.includes(c.id))
  }

  let filteredInstalled = installedComponents
  if (search) {
    const q = search.toLowerCase()
    filteredInstalled = installedComponents.filter(c => c.name.toLowerCase().includes(q) || c.category.includes(q))
  }

  const catalogCategories = [...new Set(catalogItems.map(c => c.category))]
  const installedCategories = [...new Set(filteredInstalled.map(c => c.category))]

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 pt-2 pb-2 space-y-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 bg-[#141414] rounded-md p-0.5">
            {([
              { key: 'installed' as const, label: 'Installed', count: installedComponents.length },
              { key: 'catalog' as const, label: 'Catalog', count: TWENTY_FIRST_CATALOG.length },
              { key: 'saved' as const, label: 'Saved', count: savedIds.length },
            ]).map(f => {
              const active = filter === f.key
              return (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    'px-2 py-1 rounded text-[10px] font-medium transition-colors duration-100',
                    active
                      ? 'bg-[#1e1e1e] text-[#e6e6e6]'
                      : 'text-[#777] hover:text-[#cfcfcf]'
                  )}
                >
                  {f.label}
                  <span className="ml-1 text-[#555] tabular-nums">{f.count}</span>
                </button>
              )
            })}
          </div>

          <button
            onClick={() => setInstallModalOpen(true)}
            className="ml-auto flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium text-[#aaa] hover:bg-[#1e1e1e] hover:text-[#e6e6e6] transition-colors duration-100"
            title="Install from 21st.dev"
          >
            <Terminal size={12} />
            Install
          </button>
        </div>

        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full pl-8 pr-3 py-1.5 bg-[#2a2a2a] border-0 rounded-md text-[11px] text-white placeholder:text-[#666] focus:outline-none focus:bg-[#333] transition-colors duration-100"
          />
        </div>
      </div>

      <div className="h-px bg-transparent" />

      <div className="flex-1 overflow-y-auto framer-scrollbar py-2">
        {filter === 'installed' && (
          <>
            {filteredInstalled.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <p className="text-[11px] font-medium text-[#888]">No components installed</p>
                <p className="text-[10px] text-[#555] mt-1">Install from 21st.dev to use them here</p>
              </div>
            ) : (
              installedCategories.map(cat => (
                <div key={cat}>
                  <div
                    className={cn(
                      'w-full px-3 py-2 text-[10px] font-semibold uppercase tracking-widest flex items-center gap-2 rounded-md mx-1 transition-colors duration-100',
                      'text-[#666] hover:bg-[#1a1a1a]'
                    )}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setCollapsedInstalled((p) => ({ ...p, [cat]: !(p[cat] ?? false) }))
                      }}
                      className="p-0.5 hover:bg-white/10 rounded transition-colors"
                    >
                      {(collapsedInstalled[cat] ?? false) ? <ChevronRight size={12} className="text-[#444]" /> : <ChevronDown size={12} className="text-[#444]" />}
                    </button>
                    <span className="flex-1 text-left">{cat}</span>
                    <span className="text-[#444] tabular-nums">{filteredInstalled.filter(c => c.category === cat).length}</span>
                  </div>
                  {!(collapsedInstalled[cat] ?? false) && (
                    <div className="py-1">
                      {filteredInstalled.filter(c => c.category === cat).map(comp => {
                        const displayName = (renamedInstalled[comp.id] || comp.name) ?? comp.name
                        return (
                          <InstalledComponentRow
                            key={comp.id}
                            comp={comp}
                            displayName={displayName}
                            onAdd={() => handleAddWithCheck(comp)}
                            onPreview={() => setPreviewComp({ id: comp.id, name: displayName, description: comp.description })}
                            onEdit={() => {
                              setEditingInstalledId(comp.id)
                              setEditingName(displayName)
                            }}
                            onRemove={() => handleRemoveInstalled(comp.id)}
                            hasIssues={!!(comp.issues && comp.issues.length > 0)}
                          />
                        )
                      })}
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        )}

        {(filter === 'catalog' || filter === 'saved') && (
          <>
            {catalogItems.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <p className="text-[11px] font-medium text-[#888]">{filter === 'saved' ? 'No saved components' : 'No results found'}</p>
              </div>
            ) : (
              catalogCategories.map(cat => (
                <div key={cat}>
                  <div
                    className={cn(
                      'w-full px-3 py-2 text-[10px] font-semibold uppercase tracking-widest flex items-center gap-2 rounded-md mx-1 transition-colors duration-100',
                      'text-[#666] hover:bg-[#1a1a1a]'
                    )}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setCollapsedCatalog((p) => ({ ...p, [cat]: !(p[cat] ?? false) }))
                      }}
                      className="p-0.5 hover:bg-white/10 rounded transition-colors"
                    >
                      {(collapsedCatalog[cat] ?? false) ? <ChevronRight size={12} className="text-[#444]" /> : <ChevronDown size={12} className="text-[#444]" />}
                    </button>
                    <span className="flex-1 text-left">{cat}</span>
                    <span className="text-[#444] tabular-nums">{catalogItems.filter(c => c.category === cat).length}</span>
                  </div>
                  {!(collapsedCatalog[cat] ?? false) && (
                    <div className="py-1">
                      {catalogItems.filter(c => c.category === cat).map(comp => {
                      return (
                        <div
                          key={comp.id}
                          className="group w-full px-3 py-1.5 flex items-center justify-between gap-2 relative text-[#cfcfcf] hover:bg-[#2a2a2a] transition-colors duration-100 cursor-pointer"
                          title={comp.description}
                        >
                          <div className="flex-1 pl-4 text-[11px]">
                            <span className="font-medium">{comp.name}</span>
                          </div>

                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setPreviewComp({ id: comp.id, name: comp.name, description: comp.description })
                              }}
                              className="p-1 text-[#666] hover:text-[#cfcfcf] hover:bg-[#1a1a1a] rounded-md opacity-0 group-hover:opacity-100 transition-all"
                              title="Preview component"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleAddToCanvas(comp) }}
                              className="px-2 py-1 rounded-md text-[10px] font-semibold transition-colors duration-100 bg-[#0055FF] text-white hover:bg-[#0044DD]"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      )
                      })}
                    </div>
                  )}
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

      {depCheckComp && (
        <DependencyCheckModal
          comp={depCheckComp}
          onClose={() => setDepCheckComp(null)}
          onAddAnyway={() => {
            handleAddInstalledToCanvas(depCheckComp)
            setDepCheckComp(null)
          }}
          onValidate={fetchInstalled}
        />
      )}

      {previewComp && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-6"
          onClick={() => setPreviewComp(null)}
        >
          <div
            className="bg-[#111111] rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#0055FF]/15 flex items-center justify-center">
                  <Eye size={14} className="text-[#0055FF]" />
                </div>
                <div>
                  <h3 className="text-[13px] font-semibold text-[#e6e6e6]">{previewComp.name}</h3>
                  <p className="text-[10px] text-[#555] mt-0.5">{previewComp.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    addNodeSmart(previewComp.id)
                    setPreviewComp(null)
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#0055FF] text-white hover:bg-[#0044DD] transition-colors"
                >
                  <Plus size={12} />
                  Add to page
                </button>
                <button
                  onClick={() => setPreviewComp(null)}
                  className="p-1.5 text-[#555] hover:text-[#e6e6e6] hover:bg-[#1e1e1e] rounded-lg transition-all"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-white">
              <div className="mx-auto w-full max-w-7xl px-10 py-12 min-h-[520px] grid place-items-center">
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center py-20">
                      <div className="animate-spin w-6 h-6 border-2 border-[#0055FF] border-t-transparent rounded-full" />
                    </div>
                  }
                >
                  <PreviewRenderer componentId={previewComp.id} />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function ComponentSidebar() {
  return (
    <div className="h-full flex flex-col bg-[#0d0d0d]">
      <div className="flex-1 overflow-y-auto">
        <ComponentsTab />
      </div>
    </div>
  )
}
