'use client'

import { useRef, useEffect, useState, Component as ReactComponent } from 'react'
import { createPortal } from 'react-dom'
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { useLayerStore } from '@/lib/page-builder/layer-store'
import { buildLayerTreeFromDOM } from '@/lib/page-builder/layer-utils'
import { componentRegistry } from '@/lib/page-builder/component-registry'
import { componentRenderers } from '@/lib/page-builder/components'
import { TwentyFirstFallback } from '@/lib/page-builder/components/twenty-first-fallback'
import { useInstalledComponent, InstalledFallback } from '@/lib/page-builder/components/InstalledComponentLoader'
import { cn } from '@/lib/utils'
import { Trash2, Copy, GripVertical, ChevronUp, ChevronDown, AlertTriangle, Plus } from 'lucide-react'
import type { NodeData } from '@/lib/page-builder/types'

interface NodeRendererProps {
  node: NodeData
  index: number
  isSelected: boolean
  isHovered?: boolean
  isPreview?: boolean
}

class ComponentErrorBoundary extends ReactComponent<
  { children: React.ReactNode; componentName: string; onRetry: () => void },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('[ComponentError]', this.props.componentName, error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || 'Unknown error'
      const isMissingProp = errorMsg.includes('Cannot read properties of undefined')
      
      return (
        <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-amber-900 mb-1">
                {this.props.componentName} Error
              </h4>
              <p className="text-xs text-amber-700 mb-2">
                {isMissingProp 
                  ? 'This component requires props that haven\'t been configured yet. Select it and add the required data in the properties panel.'
                  : errorMsg
                }
              </p>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null })
                  this.props.onRetry()
                }}
                className="text-xs px-2 py-1 bg-amber-600 text-white rounded hover:bg-amber-700 transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export function NodeRenderer({ node, index, isSelected, isHovered, isPreview = false }: NodeRendererProps) {
  const { selectNode, hoverNode, removeNode, duplicateNode, reorderNodes, updateNodeProps, pageData, selectedNodeId, hoveredNodeId, domMutations } = useEditorStore()
  const { selectLayer, hoverLayer, replaceLayerSubtree } = useLayerStore()
  const componentDef = componentRegistry[node.componentId]
  const BuiltinComponent = componentRenderers[node.componentId]
  const componentRef = useRef<HTMLDivElement>(null)
  const layerTreeBuilt = useRef(false)
  
  // ALL HOOKS MUST BE CALLED FIRST - before any conditional logic
  // Check if this is an installed custom 21st.dev component
  const isInstalledCustom = node.componentId.startsWith('21-custom-')
  const { Component: InstalledComponent, loading: installedLoading, error: installedError } = useInstalledComponent(
    isInstalledCustom ? node.componentId : ''
  )
  
  // useSortable must be called unconditionally
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: node.id,
    disabled: isPreview,
    data: { type: 'existing-node', nodeId: node.id, index },
  })

  // Check if this component is a container that can accept drops
  const isContainer = componentDef?.isContainer || false
  const isSectionComponent = ['hero', 'features', 'pricing', 'cta', 'testimonials', 'footer', 'navbar', 'social', 'form'].includes(componentDef?.category || '')
  const canAcceptDrops = isContainer || isSectionComponent

  // Make container components droppable zones
  const { setNodeRef: setDropRef, isOver: isDropOver } = useDroppable({
    id: `${node.id}-drop`,
    disabled: isPreview || !canAcceptDrops,
    data: { type: 'container-drop', nodeId: node.id },
  })

  // Build layer tree from rendered DOM when component mounts or updates
  // Uses polling for builtin components, MutationObserver for installed (async) components
  useEffect(() => {
    layerTreeBuilt.current = false

    if (isPreview) return
    // Skip if installed component is still resolving (componentRef won't be in the DOM)
    if (isInstalledCustom && installedLoading) return

    const buildTree = () => {
      const container = componentRef.current
      if (!container) return false

      // Wait until the component has actual rendered children
      if (container.children.length === 0) return false

      // Build the layer tree from the component's actual DOM
      const subtree = buildLayerTreeFromDOM(
        container,
        null,
        0,
        10,
        node.id,
        node.componentId
      )
      // Override the root layer to use node.id so it matches the outer wrapper
      subtree.id = node.id
      subtree.name = componentDef?.name || node.componentId
      subtree.type = 'component'

      // Also set data-layer-id on the wrapper div to match
      container.setAttribute('data-layer-id', node.id)

      replaceLayerSubtree(node.id, subtree)
      layerTreeBuilt.current = true
      return true
    }

    // --- Builtin components: try immediately + poll ---
    if (!isInstalledCustom) {
      if (buildTree()) return
      let attempts = 0
      const maxAttempts = 30
      const interval = setInterval(() => {
        attempts++
        if (buildTree() || attempts >= maxAttempts) clearInterval(interval)
      }, 100)
      return () => clearInterval(interval)
    }

    // --- Installed (async) components: MutationObserver + debounced rebuild ---
    // next/dynamic renders a loading placeholder first, then swaps in the actual
    // component. We observe childList mutations so we rebuild after the swap.
    let debounceTimer: ReturnType<typeof setTimeout>
    let observer: MutationObserver | undefined

    const debouncedBuild = () => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => {
        layerTreeBuilt.current = false
        buildTree()
      }, 250) // wait 250ms after last DOM mutation
    }

    const container = componentRef.current
    if (container) {
      observer = new MutationObserver(debouncedBuild)
      observer.observe(container, { childList: true, subtree: true })
      // Also attempt after a short delay for components that rendered synchronously
      debouncedBuild()
    }

    return () => {
      clearTimeout(debounceTimer)
      observer?.disconnect()
    }
  }, [node.id, node.componentId, isPreview, componentDef?.name, replaceLayerSubtree, installedLoading, isInstalledCustom])

  // For installed 21st.dev sections, find the best container div to portal children into
  const renderBuilderChildrenOutside = isInstalledCustom && canAcceptDrops
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!renderBuilderChildrenOutside || !componentRef.current) {
      setPortalContainer(null)
      return
    }
    if (isInstalledCustom && installedLoading) return

    const findBestContainer = (): HTMLElement | null => {
      const root = componentRef.current
      if (!root) return null

      const candidates: { el: HTMLElement; score: number }[] = []

      const walk = (el: HTMLElement, depth: number) => {
        const tag = el.tagName.toLowerCase()
        if (['script', 'style', 'svg', 'canvas', 'noscript'].includes(tag)) return
        if (!['div', 'section', 'main', 'article', 'header', 'footer', 'nav'].includes(tag)) return

        let score = 0
        const computed = window.getComputedStyle(el)

        if (computed.display === 'flex' && computed.flexDirection === 'column') score += 6
        else if (computed.display === 'flex') score += 3
        else if (computed.display === 'grid') score += 3

        const hasTextContent = Array.from(el.children).some(c => {
          const ct = c.tagName.toLowerCase()
          return ['h1', 'h2', 'h3', 'h4', 'p', 'button', 'a'].includes(ct)
        })
        if (hasTextContent) score += 5

        const rect = el.getBoundingClientRect()
        if (rect.width > 200 && rect.height > 80) score += 3
        if (rect.width > 400) score += 1

        if (depth >= 1 && depth <= 3) score += 2
        if (depth > 5) score -= (depth - 5)

        candidates.push({ el, score })

        for (let i = 0; i < el.children.length; i++) {
          const child = el.children[i] as HTMLElement
          if (child.nodeType === 1) walk(child, depth + 1)
        }
      }

      for (let i = 0; i < root.children.length; i++) {
        const child = root.children[i] as HTMLElement
        if (child.nodeType === 1) walk(child, 1)
      }

      if (candidates.length === 0) return root
      candidates.sort((a, b) => b.score - a.score)
      return candidates[0].el
    }

    const timer = setTimeout(() => {
      const container = findBestContainer()
      if (container) setPortalContainer(container)
    }, 350)

    let foundContainer = false
    const observer = new MutationObserver(() => {
      if (foundContainer) return
      const container = findBestContainer()
      if (container) {
        foundContainer = true
        setPortalContainer(container)
        observer.disconnect()
      }
    })

    if (componentRef.current) {
      observer.observe(componentRef.current, { childList: true, subtree: true })
    }

    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [renderBuilderChildrenOutside, installedLoading, isInstalledCustom, node.id])

  // Apply DOM mutations (hidden layers + custom ordering) after installed component renders
  const nodeMutations = isInstalledCustom ? domMutations[node.id] : undefined
  useEffect(() => {
    if (!isInstalledCustom || !componentRef.current || !nodeMutations) return
    if (isPreview) return

    const applyMutations = () => {
      const root = componentRef.current
      if (!root) return

      // Apply hidden layers
      if (nodeMutations.hiddenLayers.length > 0) {
        for (const layerId of nodeMutations.hiddenLayers) {
          const el = root.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
          if (el) el.style.display = 'none'
        }
      }

      // Apply custom layer ordering
      for (const [parentLayerId, childOrder] of Object.entries(nodeMutations.layerOrder)) {
        const parentEl = parentLayerId === '__root'
          ? root
          : root.querySelector(`[data-layer-id="${parentLayerId}"]`) as HTMLElement
        if (!parentEl) continue

        // Reorder children according to stored order
        for (const childId of childOrder) {
          const childEl = parentEl.querySelector(`:scope > [data-layer-id="${childId}"]`) as HTMLElement
          if (childEl) parentEl.appendChild(childEl)
        }
      }
    }

    // Apply after a short delay to ensure DOM is ready
    const timer = setTimeout(applyMutations, 400)
    return () => clearTimeout(timer)
  }, [isInstalledCustom, isPreview, nodeMutations, node.id])

  // --- All hooks are now above this line ---

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  // Find parent to determine sibling count for move up/down
  const findParentNode = (root: NodeData, targetId: string): NodeData | null => {
    for (const child of root.children) {
      if (child.id === targetId) return root
      const found = findParentNode(child, targetId)
      if (found) return found
    }
    return null
  }
  const parentNode = findParentNode(pageData.root, node.id)
  const siblingCount = parentNode?.children.length ?? pageData.root.children.length
  const parentId = parentNode?.id ?? 'root'
  const canMoveUp = index > 0
  const canMoveDown = index < siblingCount - 1

  // Determine which component to render (after all hooks)
  let Component: React.ComponentType<any> | null = null
  if (BuiltinComponent) {
    Component = BuiltinComponent
  } else if (isInstalledCustom && InstalledComponent) {
    Component = InstalledComponent
  } else if (node.componentId.startsWith('21-')) {
    Component = TwentyFirstFallback
  }

  // Show loading state for installed components being resolved
  if (isInstalledCustom && installedLoading) {
    return (
      <div className="flex items-center justify-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <div className="text-center">
          <div className="animate-spin w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-xs text-gray-500">Loading component...</p>
        </div>
      </div>
    )
  }

  // Show fallback for installed components that failed to load
  if (isInstalledCustom && (!Component || installedError)) {
    return <InstalledFallback name={componentDef?.name || node.componentId} error={installedError || undefined} />
  }

  if (!componentDef || !Component) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
        Unknown component: {node.componentId}
      </div>
    )
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    selectNode(node.id)

    // Layer detection: walk up from click target to find nearest data-layer-id
    // This finds the innermost clicked element (button, text, inner div) not just the wrapper
    const target = e.target as HTMLElement
    const layerEl = target.closest('[data-layer-id]')
    if (layerEl) {
      const layerId = layerEl.getAttribute('data-layer-id')
      if (layerId) selectLayer(layerId)
    } else {
      selectLayer(node.id)
    }
  }

  const handleLayerHover = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    const layerEl = target.closest('[data-layer-id]')
    if (layerEl) {
      const layerId = layerEl.getAttribute('data-layer-id')
      if (layerId) hoverLayer(layerId)
    }
  }

  const handleLayerHoverLeave = () => {
    hoverLayer(null)
  }

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    // Find the nearest text-containing element and make it contentEditable
    const target = e.target as HTMLElement
    const tag = target.tagName.toLowerCase()
    const textTags = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'label', 'button', 'a', 'strong', 'em']
    const editableEl = textTags.includes(tag)
      ? target
      : target.closest(textTags.map(t => t).join(',')) as HTMLElement | null

    if (editableEl && componentRef.current?.contains(editableEl)) {
      editableEl.contentEditable = 'true'
      editableEl.focus()
      // Select all text
      const range = document.createRange()
      range.selectNodeContents(editableEl)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      editableEl.style.outline = '1.5px solid #0055FF'
      editableEl.style.outlineOffset = '1px'
      editableEl.style.borderRadius = '2px'

      const finish = () => {
        editableEl.contentEditable = 'false'
        editableEl.style.outline = ''
        editableEl.style.outlineOffset = ''
        editableEl.style.borderRadius = ''
        // Update layer content in store
        const layerId = editableEl.getAttribute('data-layer-id')
        if (layerId) {
          const { updateLayerText } = useLayerStore.getState()
          updateLayerText(layerId, editableEl.textContent || '')
        }
        editableEl.removeEventListener('blur', finish)
        editableEl.removeEventListener('keydown', onKey)
      }
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); editableEl.blur() }
        if (ev.key === 'Escape') { editableEl.blur() }
      }
      editableEl.addEventListener('blur', finish)
      editableEl.addEventListener('keydown', onKey)
    }
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    removeNode(node.id)
  }

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation()
    duplicateNode(node.id)
  }

  const handleMoveUp = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!canMoveUp) return
    reorderNodes(parentId, index, index - 1)
    const { layerTree, reorderLayers } = useLayerStore.getState()
    reorderLayers(parentId, index, index - 1)
  }

  const handleMoveDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!canMoveDown) return
    reorderNodes(parentId, index, index + 1)
    const { layerTree, reorderLayers } = useLayerStore.getState()
    reorderLayers(parentId, index, index + 1)
  }

  const mergedProps = { ...componentDef.defaultProps, ...node.props }
  const renderProps = Component === TwentyFirstFallback
    ? { ...mergedProps, __componentId: node.componentId }
    : mergedProps

  // Only show the "Drop components here" placeholder for built-in sections, not installed ones.
  // Installed sections use portal injection + layer detection for drop targeting.
  const renderedChildren = canAcceptDrops ? (
    node.children.length > 0 ? (
      <SortableContext items={node.children.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div className="px-4 pb-4 space-y-2">
          {node.children.map((child, i) => (
            <NodeRenderer
              key={child.id}
              node={child}
              index={i}
              isSelected={selectedNodeId === child.id}
              isHovered={hoveredNodeId === child.id}
              isPreview={false}
            />
          ))}
        </div>
      </SortableContext>
    ) : !renderBuilderChildrenOutside ? (
      <div className="px-4 pb-4">
        <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center">
          <Plus className="w-6 h-6 mx-auto mb-2 text-gray-400" />
          <p className="text-sm text-gray-500">Drop components here</p>
        </div>
      </div>
    ) : null
  ) : null

  const renderedChildrenPreview = canAcceptDrops && node.children.length > 0 ? (
    <div className="px-6 pb-6 -mt-4">
      {node.children.map((child, i) => (
        <NodeRenderer
          key={child.id}
          node={child}
          index={i}
          isSelected={false}
          isPreview={true}
        />
      ))}
    </div>
  ) : null

  if (isPreview) {
    return (
      <div ref={renderBuilderChildrenOutside ? componentRef : undefined}>
        <Component {...renderProps}>
          {!renderBuilderChildrenOutside && renderedChildrenPreview}
        </Component>
        {renderBuilderChildrenOutside && renderedChildrenPreview
          ? (portalContainer
              ? createPortal(renderedChildrenPreview, portalContainer)
              : renderedChildrenPreview)
          : null}
      </div>
    )
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-layer-id={node.id}
      data-layer-type="component"
      data-component-name={componentDef.name}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => hoverNode(node.id)}
      onMouseLeave={() => { hoverNode(null); handleLayerHoverLeave() }}
      onMouseMove={handleLayerHover}
      className={cn(
        'relative group transition-all duration-100',
        isSelected && 'z-10',
        isDragging && 'opacity-30 scale-[0.98]'
      )}
    >
      {!isDragging && (
        <div
          {...attributes}
          {...listeners}
          className={cn(
            'absolute -left-8 top-1/2 -translate-y-1/2 z-50 cursor-grab active:cursor-grabbing',
            'p-0.5 rounded-[3px] bg-[#1e1e1e]/90 border border-[#333] shadow-sm',
            'opacity-0 group-hover:opacity-100 transition-opacity duration-100'
          )}
          title="Drag to reorder"
        >
          <GripVertical size={11} className="text-[#666]" />
        </div>
      )}

      {isSelected && (
        <div className="absolute -top-9 right-0 flex items-center gap-px bg-[#1a1a1a]/95 backdrop-blur-sm text-white px-0.5 py-0.5 rounded-[4px] text-[10px] z-50 shadow-lg border border-[#2a2a2a]">
          <button
            onClick={handleMoveUp}
            disabled={!canMoveUp}
            className={cn('p-[3px] rounded-[3px] transition-colors', canMoveUp ? 'hover:bg-[#2a2a2a]' : 'opacity-25 cursor-not-allowed')}
            title="Move up"
          >
            <ChevronUp size={12} />
          </button>
          <button
            onClick={handleMoveDown}
            disabled={!canMoveDown}
            className={cn('p-[3px] rounded-[3px] transition-colors', canMoveDown ? 'hover:bg-[#2a2a2a]' : 'opacity-25 cursor-not-allowed')}
            title="Move down"
          >
            <ChevronDown size={12} />
          </button>
          <div className="w-px h-3 bg-[#333] mx-0.5" />
          <button onClick={handleDuplicate} className="p-[3px] hover:bg-[#2a2a2a] rounded-[3px] transition-colors duration-100" title="Duplicate">
            <Copy size={11} />
          </button>
          <button onClick={handleDelete} className="p-[3px] hover:bg-[#ef4444]/60 rounded-[3px] transition-colors duration-100" title="Delete">
            <Trash2 size={11} />
          </button>
        </div>
      )}


      {/* Render the actual component with droppable wrapper if it can accept drops */}
      <div 
        ref={canAcceptDrops ? setDropRef : undefined}
        className={cn(
          canAcceptDrops && 'min-h-[50px]',
          isDropOver && canAcceptDrops && 'ring-2 ring-[#0055FF] ring-offset-2 ring-offset-transparent rounded-sm'
        )}
        data-droppable-id={`${node.id}-drop`}
      >
        <div ref={componentRef}>
          <ComponentErrorBoundary 
            componentName={componentDef.name}
            onRetry={() => {
              // Force re-render by updating props to trigger component remount
              updateNodeProps(node.id, { ...node.props })
            }}
          >
            <Component {...renderProps}>
              {!renderBuilderChildrenOutside && renderedChildren}
            </Component>
            {renderBuilderChildrenOutside && renderedChildren
              ? (portalContainer
                  ? createPortal(renderedChildren, portalContainer)
                  : renderedChildren)
              : null}
          </ComponentErrorBoundary>
        </div>
      </div>
    </div>
  )
}
