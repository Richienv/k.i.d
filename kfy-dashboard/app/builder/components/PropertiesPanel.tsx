'use client'

import { useEditorStore } from '@/lib/page-builder/editor-store'
import { componentRegistry } from '@/lib/page-builder/component-registry'
import { cn } from '@/lib/utils'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useState, useMemo } from 'react'
import type { NodeData } from '@/lib/page-builder/types'

function findNode(root: NodeData, id: string): NodeData | null {
  if (root.id === id) return root
  for (const child of root.children) {
    const found = findNode(child, id)
    if (found) return found
  }
  return null
}

export function PropertiesPanel() {
  const { selectedNodeId, pageData, updateNodeProps, updateNodeStyles, removeNode } = useEditorStore()
  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null
    return findNode(pageData.root, selectedNodeId)
  }, [selectedNodeId, pageData])
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    props: true,
    styles: false,
  })

  if (!selectedNode) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-[#2a2a2a]">
          <h2 className="text-[16px] font-semibold text-[#e6e6e6]">Properties</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-[#6e6e6e] text-[13px] text-center">
            Select a component on the canvas to edit its properties
          </p>
        </div>
      </div>
    )
  }

  const componentDef = componentRegistry[selectedNode.componentId]
  if (!componentDef) return null

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  const handlePropChange = (name: string, value: any) => {
    updateNodeProps(selectedNode.id, { [name]: value })
  }

  const handleStyleChange = (name: string, value: any) => {
    updateNodeStyles(selectedNode.id, { [name]: value })
  }

  const renderPropInput = (schema: any) => {
    const currentValue = selectedNode.props[schema.name] ?? schema.default

    switch (schema.type) {
      case 'string':
      case 'richtext':
        return (
          <div key={schema.name} className="mb-4">
            <label className="block text-xs text-[#a0a0a0] mb-1.5">
              {schema.label}
            </label>
            <input
              type="text"
              value={currentValue || ''}
              onChange={(e) => handlePropChange(schema.name, e.target.value)}
              placeholder={schema.placeholder}
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
            />
            {schema.helpText && (
              <p className="text-xs text-gray-500 mt-1">{schema.helpText}</p>
            )}
          </div>
        )

      case 'number':
        return (
          <div key={schema.name} className="mb-4">
            <label className="block text-xs text-[#a0a0a0] mb-1.5">
              {schema.label}
            </label>
            <input
              type="number"
              value={currentValue || 0}
              onChange={(e) => handlePropChange(schema.name, parseFloat(e.target.value))}
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
            />
          </div>
        )

      case 'boolean':
        return (
          <div key={schema.name} className="mb-4 flex items-center gap-2">
            <input
              type="checkbox"
              checked={currentValue || false}
              onChange={(e) => handlePropChange(schema.name, e.target.checked)}
              className="w-4 h-4 rounded border-[#2a2a2a] bg-[#1a1a1a] text-[#6366f1] accent-[#6366f1]"
            />
            <label className="text-xs text-[#a0a0a0]">{schema.label}</label>
          </div>
        )

      case 'select':
        return (
          <div key={schema.name} className="mb-4">
            <label className="block text-xs text-[#a0a0a0] mb-1.5">
              {schema.label}
            </label>
            <select
              value={currentValue || schema.default}
              onChange={(e) => handlePropChange(schema.name, e.target.value)}
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
            >
              {schema.options?.map((option: string) => (
                <option key={option} value={option} className="bg-[#0d0d0d]">
                  {option}
                </option>
              ))}
            </select>
          </div>
        )

      case 'multiselect':
        const selectedValues = (currentValue || '').split(',').filter(Boolean)
        return (
          <div key={schema.name} className="mb-4">
            <label className="block text-xs text-[#a0a0a0] mb-1.5">
              {schema.label}
            </label>
            <div className="space-y-1">
              {schema.options?.map((option: string) => (
                <label key={option} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(option)}
                    onChange={(e) => {
                      const newValues = e.target.checked
                        ? [...selectedValues, option]
                        : selectedValues.filter((v: string) => v !== option)
                      handlePropChange(schema.name, newValues.join(','))
                    }}
                    className="w-4 h-4 rounded border-[#2a2a2a] bg-[#1a1a1a] text-[#6366f1] accent-[#6366f1]"
                  />
                  <span className="text-sm text-[#a0a0a0]">{option}</span>
                </label>
              ))}
            </div>
          </div>
        )

      case 'url':
        return (
          <div key={schema.name} className="mb-4">
            <label className="block text-xs text-[#a0a0a0] mb-1.5">
              {schema.label}
            </label>
            <input
              type="url"
              value={currentValue || ''}
              onChange={(e) => handlePropChange(schema.name, e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
            />
          </div>
        )

      case 'image':
        return (
          <div key={schema.name} className="mb-4">
            <label className="block text-xs text-[#a0a0a0] mb-1.5">
              {schema.label}
            </label>
            <input
              type="text"
              value={currentValue || ''}
              onChange={(e) => handlePropChange(schema.name, e.target.value)}
              placeholder="Image URL..."
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
            />
          </div>
        )

      case 'color':
        return (
          <div key={schema.name} className="mb-4">
            <label className="block text-xs text-[#a0a0a0] mb-1.5">
              {schema.label}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={currentValue || '#000000'}
                onChange={(e) => handlePropChange(schema.name, e.target.value)}
                className="w-8 h-8 rounded border-0 cursor-pointer"
              />
              <input
                type="text"
                value={currentValue || ''}
                onChange={(e) => handlePropChange(schema.name, e.target.value)}
                className="flex-1 px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
              />
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[#2a2a2a]">
        <h2 className="text-[16px] font-semibold text-[#e6e6e6]">Properties</h2>
        <p className="text-xs text-[#a0a0a0] mt-1">{componentDef.name}</p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Component Info */}
        <div className="mb-6 p-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg">
          <div className="text-[13px] font-medium text-[#e6e6e6]">{componentDef.name}</div>
          <div className="text-xs text-[#a0a0a0] mt-1">{componentDef.description}</div>
        </div>

        {/* Props Section */}
        <div className="mb-4">
          <button
            onClick={() => toggleSection('props')}
            className="flex items-center gap-1 text-[13px] font-medium text-[#a0a0a0] hover:text-[#e6e6e6] mb-3 transition-colors duration-200"
          >
            {expandedSections.props ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            Component Props
          </button>
          
          {expandedSections.props && (
            <div>
              {componentDef.propsSchema.length > 0 ? (
                componentDef.propsSchema.map((schema) => renderPropInput(schema))
              ) : (
                <p className="text-xs text-[#6e6e6e]">No editable properties</p>
              )}
            </div>
          )}
        </div>

        {/* Styles Section */}
        <div className="mb-4">
          <button
            onClick={() => toggleSection('styles')}
            className="flex items-center gap-1 text-[13px] font-medium text-[#a0a0a0] hover:text-[#e6e6e6] mb-3 transition-colors duration-200"
          >
            {expandedSections.styles ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            Styles
          </button>
          
          {expandedSections.styles && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-[#a0a0a0] mb-1.5">Padding</label>
                <input
                  type="text"
                  value={selectedNode.styles.padding || ''}
                  onChange={(e) => handleStyleChange('padding', e.target.value)}
                  placeholder="e.g., 16px 24px"
                  className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a0a0a0] mb-1.5">Margin</label>
                <input
                  type="text"
                  value={selectedNode.styles.margin || ''}
                  onChange={(e) => handleStyleChange('margin', e.target.value)}
                  placeholder="e.g., 16px 24px"
                  className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a0a0a0] mb-1.5">Background Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={(selectedNode.styles.backgroundColor as string) || '#ffffff'}
                    onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
                    className="w-8 h-8 rounded border-0 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={(selectedNode.styles.backgroundColor as string) || ''}
                    onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
                    className="flex-1 px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-sm text-[#e6e6e6] focus:outline-none focus:border-[#6366f1] focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)] transition-all duration-200"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-6 pt-4 border-t border-[#2a2a2a]">
          <button
            onClick={() => removeNode(selectedNode.id)}
            className="w-full px-4 py-2 bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] rounded-lg hover:bg-[#ef4444]/20 transition-colors duration-200 text-sm font-medium"
          >
            Delete Component
          </button>
        </div>
      </div>
    </div>
  )
}
