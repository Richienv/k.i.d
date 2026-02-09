'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useLayerStore } from '@/lib/page-builder/layer-store'
import { useEditorStore } from '@/lib/page-builder/editor-store'
import { ChevronUp, ChevronDown, Trash2 } from 'lucide-react'

interface OverlayRect {
  top: number
  left: number
  width: number
  height: number
}

export function SelectionOverlay() {
  const { selectedLayerId, hoveredLayerId, removeLayer, selectLayer } = useLayerStore()
  const { selectedNodeId, pageData, hideInstalledLayer, reorderInstalledLayer } = useEditorStore()
  const [selectionRect, setSelectionRect] = useState<OverlayRect | null>(null)
  const [hoverRect, setHoverRect] = useState<OverlayRect | null>(null)
  const [selectionLabel, setSelectionLabel] = useState<string>('')
  const [hoverLabel, setHoverLabel] = useState<string>('')
  const canvasRef = useRef<HTMLElement | null>(null)
  const rafRef = useRef<number>(0)

  // Detect if the selected layer is an inner element of an installed 21st.dev section
  const isInnerInstalledLayer = (() => {
    if (!selectedLayerId || !selectedNodeId || selectedLayerId === selectedNodeId) return false
    const findNode = (root: any, id: string): any => {
      if (root.id === id) return root
      for (const c of root.children || []) {
        const f = findNode(c, id)
        if (f) return f
      }
      return null
    }
    const node = findNode(pageData.root, selectedNodeId)
    return node && node.componentId.startsWith('21-custom-')
  })()

  const getCanvasOffset = useCallback(() => {
    if (!canvasRef.current) {
      // Find the canvas scroll container
      canvasRef.current = document.querySelector('[data-canvas-container]') as HTMLElement
    }
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect()
      return { top: rect.top, left: rect.left, scrollTop: canvasRef.current.scrollTop, scrollLeft: canvasRef.current.scrollLeft }
    }
    return { top: 0, left: 0, scrollTop: 0, scrollLeft: 0 }
  }, [])

  const getElementRect = useCallback((layerId: string): { rect: OverlayRect; label: string } | null => {
    const el = document.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
    if (!el) return null

    const domRect = el.getBoundingClientRect()
    const tag = el.tagName.toLowerCase()
    const layerType = el.getAttribute('data-layer-type')
    const label = layerType === 'component'
      ? (el.getAttribute('data-component-name') || tag)
      : tag

    return {
      rect: {
        top: domRect.top,
        left: domRect.left,
        width: domRect.width,
        height: domRect.height,
      },
      label,
    }
  }, [])

  // Update overlay positions on every animation frame
  const updatePositions = useCallback(() => {
    if (selectedLayerId) {
      const info = getElementRect(selectedLayerId)
      if (info) {
        setSelectionRect(info.rect)
        setSelectionLabel(info.label)
      } else {
        setSelectionRect(null)
      }
    } else {
      setSelectionRect(null)
    }

    if (hoveredLayerId && hoveredLayerId !== selectedLayerId) {
      const info = getElementRect(hoveredLayerId)
      if (info) {
        setHoverRect(info.rect)
        setHoverLabel(info.label)
      } else {
        setHoverRect(null)
      }
    } else {
      setHoverRect(null)
    }

    rafRef.current = requestAnimationFrame(updatePositions)
  }, [selectedLayerId, hoveredLayerId, getElementRect])

  useEffect(() => {
    rafRef.current = requestAnimationFrame(updatePositions)
    return () => cancelAnimationFrame(rafRef.current)
  }, [updatePositions])

  return (
    <>
      {/* Hover overlay */}
      {hoverRect && (
        <div
          style={{
            position: 'fixed',
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
            border: '1px solid rgba(82,139,255,0.55)',
            pointerEvents: 'none',
            zIndex: 39,
            transition: 'all 0.05s ease-out',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -18,
              left: -1,
              background: 'rgba(82,139,255,0.9)',
              color: 'white',
              fontSize: 9,
              fontWeight: 500,
              fontFamily: 'Inter, system-ui, sans-serif',
              padding: '1.5px 5px',
              borderRadius: '3px 3px 3px 0',
              whiteSpace: 'nowrap',
              lineHeight: '13px',
              letterSpacing: '0.01em',
            }}
          >
            {hoverLabel}
          </div>
        </div>
      )}

      {/* Selection overlay */}
      {selectionRect && (
        <div
          style={{
            position: 'fixed',
            top: selectionRect.top,
            left: selectionRect.left,
            width: selectionRect.width,
            height: selectionRect.height,
            border: '1.5px solid #0055FF',
            pointerEvents: 'none',
            zIndex: 40,
            transition: 'all 0.05s ease-out',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -19,
              left: -1.5,
              background: '#0055FF',
              color: 'white',
              fontSize: 9,
              fontWeight: 600,
              fontFamily: 'Inter, system-ui, sans-serif',
              padding: '1.5px 6px',
              borderRadius: '3px 3px 3px 0',
              whiteSpace: 'nowrap',
              lineHeight: '13px',
              letterSpacing: '0.01em',
              boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
            }}
          >
            {selectionLabel}
          </div>

          {/* Dimension indicator */}
          <div
            style={{
              position: 'absolute',
              bottom: -18,
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#0055FF',
              color: 'white',
              fontSize: 9,
              fontWeight: 500,
              fontFamily: 'Inter, system-ui, sans-serif',
              padding: '1px 5px',
              borderRadius: 3,
              whiteSpace: 'nowrap',
              lineHeight: '13px',
              letterSpacing: '0.02em',
              boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
            }}
          >
            {Math.round(selectionRect.width)} × {Math.round(selectionRect.height)}
          </div>

          {/* Corner resize handles */}
          <ResizeHandle position="top-left" />
          <ResizeHandle position="top-right" />
          <ResizeHandle position="bottom-left" />
          <ResizeHandle position="bottom-right" />

          {/* Edge midpoint handles */}
          <ResizeHandle position="top-center" />
          <ResizeHandle position="bottom-center" />
          <ResizeHandle position="left-center" />
          <ResizeHandle position="right-center" />

          {/* Inner layer controls: move up/down + delete for installed section elements */}
          {isInnerInstalledLayer && selectedLayerId && selectedNodeId && (
            <div
              style={{
                position: 'absolute',
                top: -20,
                right: -1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                background: '#1a1a1a',
                borderRadius: 4,
                padding: '1px 2px',
                pointerEvents: 'auto',
                zIndex: 50,
                boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                border: '1px solid #333',
              }}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  reorderInstalledLayer(selectedNodeId, selectedLayerId, 'up')
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  padding: '2px 3px',
                  borderRadius: 3,
                  display: 'flex',
                  alignItems: 'center',
                }}
                title="Move up"
              >
                <ChevronUp size={12} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  reorderInstalledLayer(selectedNodeId, selectedLayerId, 'down')
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  padding: '2px 3px',
                  borderRadius: 3,
                  display: 'flex',
                  alignItems: 'center',
                }}
                title="Move down"
              >
                <ChevronDown size={12} />
              </button>
              <div style={{ width: 1, height: 12, background: '#444', margin: '0 1px' }} />
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  hideInstalledLayer(selectedNodeId, selectedLayerId)
                  removeLayer(selectedLayerId)
                  selectLayer(selectedNodeId)
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ef4444',
                  cursor: 'pointer',
                  padding: '2px 3px',
                  borderRadius: 3,
                  display: 'flex',
                  alignItems: 'center',
                }}
                title="Delete element"
              >
                <Trash2 size={11} />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

// --- Resize Handle ---

type HandlePosition =
  | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  | 'top-center' | 'bottom-center' | 'left-center' | 'right-center'

function ResizeHandle({ position }: { position: HandlePosition }) {
  const isCorner = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(position)
  const isHorizontalEdge = position === 'top-center' || position === 'bottom-center'

  // Framer-style: corners are small squares, edges are thin rectangular bars
  const w = isCorner ? 6 : isHorizontalEdge ? 10 : 4
  const h = isCorner ? 6 : isHorizontalEdge ? 4 : 10
  const halfW = w / 2
  const halfH = h / 2

  const positionStyles: Record<HandlePosition, React.CSSProperties> = {
    'top-left': { top: -halfH, left: -halfW, cursor: 'nwse-resize' },
    'top-right': { top: -halfH, right: -halfW, cursor: 'nesw-resize' },
    'bottom-left': { bottom: -halfH, left: -halfW, cursor: 'nesw-resize' },
    'bottom-right': { bottom: -halfH, right: -halfW, cursor: 'nwse-resize' },
    'top-center': { top: -halfH, left: '50%', marginLeft: -halfW, cursor: 'ns-resize' },
    'bottom-center': { bottom: -halfH, left: '50%', marginLeft: -halfW, cursor: 'ns-resize' },
    'left-center': { left: -halfW, top: '50%', marginTop: -halfH, cursor: 'ew-resize' },
    'right-center': { right: -halfW, top: '50%', marginTop: -halfH, cursor: 'ew-resize' },
  }

  return (
    <div
      style={{
        position: 'absolute',
        width: w,
        height: h,
        background: '#fff',
        border: '1.5px solid #2a2a2a',
        borderRadius: isCorner ? 1 : 1,
        pointerEvents: 'auto',
        zIndex: 41,
        boxShadow: '0 0 2px rgba(0,0,0,0.15)',
        ...positionStyles[position],
      }}
    />
  )
}
