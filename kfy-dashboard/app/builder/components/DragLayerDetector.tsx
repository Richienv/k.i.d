'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useDndContext } from '@dnd-kit/core'
import { useLayerStore } from '@/lib/page-builder/layer-store'
import { findLayer } from '@/lib/page-builder/layer-utils'

/**
 * Framer-like layer detection during drag.
 * 
 * When a new component is being dragged over the canvas, this component:
 * 1. Tracks which inner DOM layer (data-layer-id) the pointer is over
 * 2. Highlights that layer with a visual drop indicator
 * 3. Exposes the targeted layer info for handleDragEnd to use
 * 
 * This enables precise "div inside div" targeting like Framer.
 */

interface DropTargetLayer {
  layerId: string
  nodeId: string | null  // The parent NodeData id (component node)
  rect: DOMRect
  element: HTMLElement
  layerName: string
  depth: number
}

// Global ref so handleDragEnd can read the current target
let currentDropTargetLayer: DropTargetLayer | null = null

export function getDropTargetLayer(): DropTargetLayer | null {
  return currentDropTargetLayer
}

export function clearDropTargetLayer() {
  currentDropTargetLayer = null
}

export function DragLayerDetector() {
  const { active } = useDndContext()
  const { layerTree } = useLayerStore()
  const [targetLayer, setTargetLayer] = useState<DropTargetLayer | null>(null)
  const rafRef = useRef<number>(0)
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const isNewComponentDrag = active?.data?.current?.type === 'new-component'
  const isExistingNodeDrag = active?.data?.current?.type === 'existing-node'
  const isAnyDrag = isNewComponentDrag || isExistingNodeDrag

  // Find which NodeData component a layer belongs to by walking up the layer tree
  const findOwnerNodeId = useCallback((layerId: string): string | null => {
    if (!layerTree.root) return null
    
    // Walk up through DOM to find the nearest ancestor with data-layer-type="component"
    const el = document.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
    if (!el) return null
    
    let current: HTMLElement | null = el
    while (current) {
      const layerType = current.getAttribute('data-layer-type')
      if (layerType === 'component') {
        return current.getAttribute('data-layer-id')
      }
      current = current.parentElement
    }
    return null
  }, [layerTree])

  // Get layer depth from the layer tree
  const getLayerDepth = useCallback((layerId: string): number => {
    if (!layerTree.root) return 0
    const layer = findLayer(layerTree.root, layerId)
    return layer?.depth ?? 0
  }, [layerTree])

  // Detect which layer the pointer is over
  const detectLayerAtPoint = useCallback((x: number, y: number): DropTargetLayer | null => {
    // Temporarily hide the drag overlay so elementFromPoint sees through it
    // dnd-kit wraps the overlay in a div with style="position: fixed", so we also hide those
    const overlays = document.querySelectorAll('[data-dnd-overlay], [style*="position: fixed"][data-rfd-drag-handle-draggable-id]') as NodeListOf<HTMLElement>
    const dndkitOverlay = document.querySelector('[data-dnd-kit-drag-overlay]') as HTMLElement | null
    overlays.forEach(el => { el.style.pointerEvents = 'none' })
    if (dndkitOverlay) dndkitOverlay.style.pointerEvents = 'none'

    const element = document.elementFromPoint(x, y) as HTMLElement | null
    
    // Restore overlay pointer events
    overlays.forEach(el => { el.style.pointerEvents = '' })
    if (dndkitOverlay) dndkitOverlay.style.pointerEvents = ''

    if (!element) return null

    // Walk up from the element to find the nearest data-layer-id
    let target: HTMLElement | null = element
    let layerEl: HTMLElement | null = null

    while (target) {
      if (target.hasAttribute('data-layer-id')) {
        layerEl = target
        break
      }
      target = target.parentElement
    }

    if (!layerEl) return null

    const layerId = layerEl.getAttribute('data-layer-id')!
    const rect = layerEl.getBoundingClientRect()
    const nodeId = findOwnerNodeId(layerId)
    const depth = getLayerDepth(layerId)

    // Get a readable name
    const tag = layerEl.tagName.toLowerCase()
    const layerType = layerEl.getAttribute('data-layer-type')
    const componentName = layerEl.getAttribute('data-component-name')
    let layerName = componentName || tag
    
    // For container-type elements, show class info
    if (['div', 'section', 'main', 'article', 'nav', 'header', 'footer'].includes(tag)) {
      const className = layerEl.className
      if (typeof className === 'string' && className) {
        const firstClass = className.split(' ')[0]
        if (firstClass && firstClass.length < 25) {
          layerName = `${tag}.${firstClass}`
        }
      }
    }

    return {
      layerId,
      nodeId,
      rect,
      element: layerEl,
      layerName,
      depth,
    }
  }, [findOwnerNodeId, getLayerDepth])

  // Track pointer during drag
  useEffect(() => {
    if (!isAnyDrag) {
      setTargetLayer(null)
      currentDropTargetLayer = null
      return
    }

    const handlePointerMove = (e: PointerEvent) => {
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    // Poll for layer detection on animation frame
    const tick = () => {
      const { x, y } = lastPointerRef.current
      if (x === 0 && y === 0) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      const detected = detectLayerAtPoint(x, y)
      
      if (detected) {
        setTargetLayer(detected)
        currentDropTargetLayer = detected
      } else {
        setTargetLayer(null)
        currentDropTargetLayer = null
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      cancelAnimationFrame(rafRef.current)
      setTargetLayer(null)
      currentDropTargetLayer = null
    }
  }, [isAnyDrag, detectLayerAtPoint])

  // Don't render anything if not dragging or no target
  if (!isAnyDrag || !targetLayer) return null

  const { rect, layerName, depth } = targetLayer

  // Color intensity based on depth (deeper = more prominent)
  const opacity = Math.min(0.4 + depth * 0.1, 0.9)

  return (
    <>
      {/* Layer highlight outline */}
      <div
        style={{
          position: 'fixed',
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          border: `2px solid rgba(0, 170, 255, ${opacity})`,
          backgroundColor: `rgba(0, 170, 255, ${Math.max(0.03, depth * 0.02)})`,
          pointerEvents: 'none',
          zIndex: 9998,
          borderRadius: 2,
          transition: 'all 0.06s ease-out',
        }}
      >
        {/* Layer name badge */}
        <div
          style={{
            position: 'absolute',
            top: -20,
            left: -2,
            background: `rgba(0, 170, 255, ${opacity})`,
            color: 'white',
            fontSize: 9,
            fontWeight: 600,
            fontFamily: 'Inter, system-ui, sans-serif',
            padding: '2px 6px',
            borderRadius: '3px 3px 3px 0',
            whiteSpace: 'nowrap',
            lineHeight: '13px',
            letterSpacing: '0.01em',
            boxShadow: '0 1px 4px rgba(0,0,0,0.25)',
          }}
        >
          {layerName}
          {depth > 0 && (
            <span style={{ opacity: 0.7, marginLeft: 4, fontSize: 8 }}>
              depth {depth}
            </span>
          )}
        </div>
      </div>
    </>
  )
}
