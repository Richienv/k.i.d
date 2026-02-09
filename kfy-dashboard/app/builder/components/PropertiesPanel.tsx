'use client'

import { useEditorStore } from '@/lib/page-builder/editor-store'
import { useLayerStore } from '@/lib/page-builder/layer-store'
import { componentRegistry } from '@/lib/page-builder/component-registry'
import { propertySchemas } from '@/lib/page-builder/property-schemas'
import { findLayer } from '@/lib/page-builder/layer-utils'
import { PropertyField } from './PropertyField'
import { cn } from '@/lib/utils'
import {
  ChevronDown,
  Box,
  Type,
  Image,
  MousePointer2,
  FormInput,
  Link2,
  Trash2,
} from 'lucide-react'
import { useState, useMemo, useEffect, useCallback } from 'react'
import type { NodeData } from '@/lib/page-builder/types'
import type { LayerNode, LayerType, PropertySection } from '@/lib/page-builder/layer-types'

function findNode(root: NodeData, id: string): NodeData | null {
  if (root.id === id) return root
  for (const child of root.children) {
    const found = findNode(child, id)
    if (found) return found
  }
  return null
}

// --- Layer type config ---

const layerTypeConfig: Record<LayerType, { icon: React.ElementType; label: string; color: string }> = {
  container: { icon: Box, label: 'Container', color: '#0055FF' },
  text: { icon: Type, label: 'Text', color: '#a78bfa' },
  image: { icon: Image, label: 'Image', color: '#34d399' },
  component: { icon: MousePointer2, label: 'Component', color: '#fbbf24' },
  input: { icon: FormInput, label: 'Input', color: '#f472b6' },
  link: { icon: Link2, label: 'Link', color: '#22d3ee' },
}

// --- Read live dimensions from DOM ---

function useComputedDimensions(layerId: string | null) {
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null)

  useEffect(() => {
    if (!layerId) { setDims(null); return }
    const el = document.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
    if (!el) { setDims(null); return }
    const rect = el.getBoundingClientRect()
    setDims({ w: Math.round(rect.width), h: Math.round(rect.height) })
  }, [layerId])

  return dims
}

// --- Framer-style collapsible section ---

function Section({
  title,
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-3 py-2 group hover:bg-[#151515] transition-colors"
      >
        <span className="text-[10px] font-semibold text-[#666] uppercase tracking-widest">{title}</span>
        <ChevronDown
          size={11}
          className={cn(
            'text-[#444] group-hover:text-[#666] transition-transform duration-150',
            open ? 'rotate-0' : '-rotate-90'
          )}
        />
      </button>
      {open && <div className="px-3 pb-2.5">{children}</div>}
    </div>
  )
}

// --- Framer-style property row (label left, control right) ---

function PropRow({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-2 min-h-[24px]', className)}>
      <span className="text-[10px] text-[#555] w-[60px] flex-shrink-0 select-none">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}

// --- Compact dimension input (Framer-style: value + unit dropdown inline) ---

function DimInput({
  value,
  computedPx,
  units,
  onChange,
}: {
  value: { value: number | 'auto'; unit: string }
  computedPx?: number
  units: string[]
  onChange: (v: { value: number | 'auto'; unit: string }) => void
}) {
  const v = value || { value: 'auto', unit: 'auto' }
  const isAuto = v.unit === 'auto' || v.value === 'auto'
  // Ensure displayVal is always a string or number, never undefined
  const displayVal = isAuto 
    ? (computedPx !== undefined ? String(computedPx) : 'auto') 
    : (v.value ?? 0)

  return (
    <div className="flex items-center gap-0.5">
      <input
        type={isAuto ? 'text' : 'number'}
        value={displayVal}
        onChange={(e) => {
          if (e.target.value === 'auto' || e.target.value === '') {
            onChange({ value: 'auto', unit: 'auto' })
          } else {
            onChange({ value: Number(e.target.value), unit: v.unit === 'auto' ? 'px' : v.unit })
          }
        }}
        className="flex-1 w-0 px-2 py-1 bg-[#161616] rounded text-[10px] text-[#ccc] text-center focus:outline-none focus:bg-[#1a1a1a] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <select
        value={v.unit}
        onChange={(e) => {
          if (e.target.value === 'auto') {
            onChange({ value: 'auto', unit: 'auto' })
          } else {
            onChange({ value: isAuto ? (computedPx ?? 0) : v.value, unit: e.target.value })
          }
        }}
        className="px-1 py-1 bg-[#161616] rounded text-[10px] text-[#777] focus:outline-none cursor-pointer"
      >
        {units.map((u) => (
          <option key={u} value={u} className="bg-[#0d0d0d]">{u === 'auto' ? 'Auto' : u}</option>
        ))}
      </select>
    </div>
  )
}

// --- Schema-driven section using PropertyField ---

function SchemaSectionUI({
  section,
  layer,
  onPropertyChange,
  defaultExpanded = true,
  computedDims,
}: {
  section: PropertySection
  layer: LayerNode
  onPropertyChange: (name: string, value: any) => void
  defaultExpanded?: boolean
  computedDims?: { w: number; h: number } | null
}) {
  return (
    <Section title={section.category} defaultOpen={defaultExpanded}>
      <div className="space-y-1.5">
        {section.properties.map((prop) => {
          if (prop.showWhen) {
            const visible = Object.entries(prop.showWhen).every(([key, val]) => {
              const layerVal = (layer.styles as any)[key] || (layer.layout as any)[key]
              return layerVal === val
            })
            if (!visible) return null
          }

          // For dimension fields (width/height), use live computed values
          if (prop.type === 'dimension' && (prop.name === 'width' || prop.name === 'height')) {
            const dimVal = (layer.styles as any)[prop.name] ?? prop.default
            const parsed = typeof dimVal === 'string'
              ? { value: 'auto' as const, unit: 'auto' }
              : dimVal
            const cpx = computedDims
              ? (prop.name === 'width' ? computedDims.w : computedDims.h)
              : undefined

            return (
              <PropRow key={prop.name} label={prop.label || prop.name}>
                <DimInput
                  value={parsed}
                  computedPx={cpx}
                  units={prop.options || ['px', '%', 'auto']}
                  onChange={(val) => onPropertyChange(prop.name, val)}
                />
              </PropRow>
            )
          }

          const currentValue =
            (layer.styles as any)[prop.name] ??
            (layer.layout as any)[prop.name] ??
            prop.default

          // Spacing and complex fields get their own row without inline label
          if (prop.type === 'spacing' || prop.type === 'align-picker' || prop.type === 'direction-picker' || prop.type === 'toggle') {
            return (
              <div key={prop.name}>
                {(prop.label || prop.name) && prop.type !== 'toggle' && (
                  <span className="text-[10px] text-[#555] mb-1 block">{prop.label || prop.name}</span>
                )}
                <PropertyField
                  definition={prop}
                  value={currentValue}
                  onChange={(val) => onPropertyChange(prop.name, val)}
                />
              </div>
            )
          }

          return (
            <PropRow key={prop.name} label={prop.label || prop.name}>
              <PropertyField
                definition={prop}
                value={currentValue}
                onChange={(val) => onPropertyChange(prop.name, val)}
              />
            </PropRow>
          )
        })}
      </div>
    </Section>
  )
}

// --- Main PropertiesPanel ---

export function PropertiesPanel() {
  const { selectedNodeId, pageData, updateNodeProps, removeNode } = useEditorStore()
  const { selectedLayerId, layerTree, updateLayerProperty, updateLayerStyle, updateLayerLayout } = useLayerStore()

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null
    return findNode(pageData.root, selectedNodeId)
  }, [selectedNodeId, pageData])

  const selectedLayer = useMemo(() => {
    if (!selectedLayerId) return null
    return findLayer(layerTree.root, selectedLayerId)
  }, [selectedLayerId, layerTree])

  const componentDef = selectedNode ? componentRegistry[selectedNode.componentId] : null
  const computedDims = useComputedDimensions(selectedLayerId)

  const handleLayerPropertyChange = useCallback((name: string, value: any) => {
    if (!selectedLayer) return
    const layoutProps = ['display', 'direction', 'justifyContent', 'alignItems', 'gap', 'wrap', 'gridTemplateColumns', 'gridTemplateRows']
    if (layoutProps.includes(name)) {
      updateLayerLayout(selectedLayer.id, { [name]: value } as any)
    } else {
      updateLayerProperty(selectedLayer.id, name, value)
    }

    // Apply to DOM for real-time preview
    const el = document.querySelector(`[data-layer-id="${selectedLayer.id}"]`) as HTMLElement
    if (el) {
      const cssProp = name.replace(/([A-Z])/g, '-$1').toLowerCase()
      if (name === 'padding' && typeof value === 'object' && 'top' in value) {
        el.style.padding = `${value.top}px ${value.right}px ${value.bottom}px ${value.left}px`
      } else if (name === 'margin' && typeof value === 'object' && 'top' in value) {
        el.style.margin = `${value.top}px ${value.right}px ${value.bottom}px ${value.left}px`
      } else if (typeof value === 'object' && value.unit) {
        el.style.setProperty(cssProp, value.value === 'auto' ? 'auto' : `${value.value}${value.unit}`)
      } else if (name === 'opacity') {
        el.style.opacity = String(value / 100)
      } else if (name === 'gap') {
        el.style.gap = `${value}px`
      } else if (name === 'content') {
        el.textContent = String(value)
      } else {
        el.style.setProperty(cssProp, String(value))
      }
    }
  }, [selectedLayer, updateLayerLayout, updateLayerProperty])

  // --- Empty state ---
  if (!selectedNode && !selectedLayer) {
    return (
      <div className="h-full flex flex-col bg-[#111111]">
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <div className="w-10 h-10 rounded-lg bg-[#141414] flex items-center justify-center mx-auto mb-3">
              <MousePointer2 size={16} className="text-[#444]" />
            </div>
            <p className="text-[#555] text-[11px] font-medium">No selection</p>
            <p className="text-[#3a3a3a] text-[10px] mt-1">Click an element to inspect</p>
          </div>
        </div>
      </div>
    )
  }

  // --- Layer-level properties (Framer-style) ---
  if (selectedLayer) {
    const typeConfig = layerTypeConfig[selectedLayer.type]
    const TypeIcon = typeConfig.icon
    const schemas = propertySchemas[selectedLayer.type] || []

    return (
      <div className="h-full flex flex-col overflow-hidden bg-[#111111]">
        {/* Header */}
        <div className="px-3 py-2 flex items-center gap-2">
          <div
            className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${typeConfig.color}18` }}
          >
            <TypeIcon size={11} style={{ color: typeConfig.color }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium text-[#ddd] truncate">{selectedLayer.name}</div>
            <div className="text-[9px] text-[#555] uppercase tracking-wider">{typeConfig.label}</div>
          </div>
          {computedDims && (
            <div className="text-[10px] text-[#555] font-mono flex-shrink-0">
              {computedDims.w} × {computedDims.h}
            </div>
          )}
        </div>

        {/* Scrollable sections */}
        <div className="flex-1 overflow-y-auto framer-scrollbar">
          {/* Schema sections */}
          {schemas.map((section, i) => (
            <SchemaSectionUI
              key={section.category}
              section={section}
              layer={selectedLayer}
              onPropertyChange={handleLayerPropertyChange}
              defaultExpanded={i < 3}
              computedDims={computedDims}
            />
          ))}

          {/* Component props (if top-level component) */}
          {selectedNode && componentDef && selectedLayer.nodeId && (
            <Section title="Content">
              <div className="space-y-1.5">
                {componentDef.propsSchema?.map((schema: any) => {
                  const currentValue = selectedNode.props[schema.name] ?? schema.default
                  return (
                    <PropRow key={schema.name} label={schema.label || schema.name}>
                      {schema.type === 'color' ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={currentValue ?? '#000000'}
                            onChange={(e) => updateNodeProps(selectedNode.id, { [schema.name]: e.target.value })}
                            className="w-5 h-5 rounded cursor-pointer bg-transparent [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-none"
                          />
                          <input
                            type="text"
                            value={currentValue ?? ''}
                            onChange={(e) => updateNodeProps(selectedNode.id, { [schema.name]: e.target.value })}
                            className="flex-1 px-2 py-1 bg-[#161616] rounded text-[11px] text-[#ccc] font-mono focus:outline-none focus:bg-[#1a1a1a]"
                          />
                        </div>
                      ) : schema.type === 'boolean' ? (
                        <div className="flex rounded bg-[#161616] p-0.5">
                          <button
                            onClick={() => updateNodeProps(selectedNode.id, { [schema.name]: true })}
                            className={cn('flex-1 px-2 py-0.5 text-[10px] rounded transition-all', currentValue ? 'bg-[#3b82f6] text-white' : 'text-[#666]')}
                          >Yes</button>
                          <button
                            onClick={() => updateNodeProps(selectedNode.id, { [schema.name]: false })}
                            className={cn('flex-1 px-2 py-0.5 text-[10px] rounded transition-all', !currentValue ? 'bg-[#3b82f6] text-white' : 'text-[#666]')}
                          >No</button>
                        </div>
                      ) : (
                        <input
                          type={schema.type === 'number' ? 'number' : 'text'}
                          value={currentValue ?? ''}
                          onChange={(e) => updateNodeProps(selectedNode.id, { [schema.name]: schema.type === 'number' ? Number(e.target.value) : e.target.value })}
                          className="w-full px-2 py-1 bg-[#161616] rounded text-[11px] text-[#ccc] focus:outline-none focus:bg-[#1a1a1a] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                      )}
                    </PropRow>
                  )
                })}
              </div>
            </Section>
          )}

          {/* Delete */}
          {selectedNode && (
            <div className="px-3 py-3">
              <button
                onClick={() => removeNode(selectedNode.id)}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#1a1a1a] text-[#ef4444]/70 rounded-md hover:bg-[#ef4444]/10 transition-colors text-[11px] font-medium"
              >
                <Trash2 size={11} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // --- Fallback: Component-level props ---
  if (selectedNode && componentDef) {
    return (
      <div className="h-full flex flex-col overflow-hidden bg-[#111111]">
        <div className="px-3 py-2">
          <div className="text-[12px] font-medium text-[#ddd]">{componentDef.name}</div>
          <div className="text-[10px] text-[#555] mt-0.5">{componentDef.description}</div>
        </div>

        <div className="flex-1 overflow-y-auto framer-scrollbar">
          <Section title="Content">
            <div className="space-y-1.5">
              {componentDef.propsSchema?.map((schema: any) => {
                const currentValue = selectedNode.props[schema.name] ?? schema.default
                return (
                  <PropRow key={schema.name} label={schema.label || schema.name}>
                    <input
                      type={schema.type === 'number' ? 'number' : 'text'}
                      value={currentValue ?? ''}
                      onChange={(e) => updateNodeProps(selectedNode.id, { [schema.name]: schema.type === 'number' ? Number(e.target.value) : e.target.value })}
                      className="w-full px-2 py-1 bg-[#161616] rounded-md text-[11px] text-[#ccc] focus:outline-none focus:bg-[#1a1a1a] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </PropRow>
                )
              })}
            </div>
          </Section>

          <div className="px-3 py-3">
            <button
              onClick={() => removeNode(selectedNode.id)}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#1a1a1a] text-[#ef4444]/70 rounded-md hover:bg-[#ef4444]/10 transition-colors text-[11px] font-medium"
            >
              <Trash2 size={11} />
              Delete
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}
