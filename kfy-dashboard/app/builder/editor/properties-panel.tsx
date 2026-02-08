"use client"

import { useEditorStore } from "@/lib/page-builder/editor-store"
import { componentRegistry } from "@/lib/page-builder/component-registry"
import { Layers, Trash2, Copy, X } from "lucide-react"

export function PropertiesPanel() {
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId)
  const pageData = useEditorStore((s) => s.pageData)
  const selectNode = useEditorStore((s) => s.selectNode)
  const removeNode = useEditorStore((s) => s.removeNode)
  const duplicateNode = useEditorStore((s) => s.duplicateNode)
  const updateNodeProps = useEditorStore((s) => s.updateNodeProps)

  // Find selected node in tree
  function findNode(node: any, id: string): any {
    if (node.id === id) return node
    for (const child of node.children || []) {
      const found = findNode(child, id)
      if (found) return found
    }
    return null
  }

  const selectedNode = selectedNodeId
    ? findNode(pageData.root, selectedNodeId)
    : null
  const def = selectedNode
    ? componentRegistry[selectedNode.componentId]
    : null

  if (!selectedNode || !def) {
    return (
      <div className="flex h-full w-72 flex-col border-l border-white/5 bg-[#0f0f1a]">
        <div className="border-b border-white/5 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-400">
            Properties
          </h2>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <Layers className="h-8 w-8 text-gray-600" />
          <p className="mt-3 text-sm text-gray-500">
            Select a component on the canvas to edit its properties
          </p>
        </div>

        {/* Layer tree */}
        <div className="border-t border-white/5 p-4">
          <h3 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-gray-500">
            Layers
          </h3>
          <div className="space-y-1">
            {pageData.root.children.map((child, i) => {
              const childDef = componentRegistry[child.componentId]
              return (
                <button
                  key={child.id}
                  onClick={() => selectNode(child.id)}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-gray-400 transition-colors hover:bg-white/5 hover:text-gray-200"
                >
                  <span className="tabular-nums text-gray-600">{i + 1}</span>
                  <span className="truncate">{childDef?.name || child.componentId}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-72 flex-col border-l border-white/5 bg-[#0f0f1a]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 p-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-400">
            Properties
          </h2>
          <p className="mt-1 text-sm font-medium text-gray-200">{def.name}</p>
        </div>
        <button
          onClick={() => selectNode(null)}
          className="rounded p-1 text-gray-500 transition-colors hover:bg-white/5 hover:text-gray-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Props editor */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-4">
          {def.propsSchema.map((schema) => (
            <div key={schema.name}>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-gray-500">
                {schema.label}
              </label>

              {schema.type === "select" ? (
                <select
                  value={selectedNode.props[schema.name] ?? schema.default}
                  onChange={(e) =>
                    updateNodeProps(selectedNode.id, {
                      [schema.name]: e.target.value,
                    })
                  }
                  className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300 outline-none focus:border-indigo-500/50"
                >
                  {schema.options?.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#1a1a2e]">
                      {opt}
                    </option>
                  ))}
                </select>
              ) : schema.type === "color" ? (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedNode.props[schema.name] ?? schema.default}
                    onChange={(e) =>
                      updateNodeProps(selectedNode.id, {
                        [schema.name]: e.target.value,
                      })
                    }
                    className="h-8 w-8 cursor-pointer rounded border border-white/10"
                  />
                  <input
                    type="text"
                    value={selectedNode.props[schema.name] ?? schema.default}
                    onChange={(e) =>
                      updateNodeProps(selectedNode.id, {
                        [schema.name]: e.target.value,
                      })
                    }
                    className="flex-1 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300 outline-none focus:border-indigo-500/50"
                  />
                </div>
              ) : schema.type === "boolean" ? (
                <button
                  onClick={() =>
                    updateNodeProps(selectedNode.id, {
                      [schema.name]: !selectedNode.props[schema.name],
                    })
                  }
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    selectedNode.props[schema.name]
                      ? "bg-indigo-500 text-white"
                      : "bg-white/5 text-gray-400"
                  }`}
                >
                  {selectedNode.props[schema.name] ? "Enabled" : "Disabled"}
                </button>
              ) : schema.type === "number" ? (
                <input
                  type="number"
                  value={selectedNode.props[schema.name] ?? schema.default}
                  onChange={(e) =>
                    updateNodeProps(selectedNode.id, {
                      [schema.name]: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300 outline-none focus:border-indigo-500/50"
                />
              ) : (
                <input
                  type="text"
                  value={selectedNode.props[schema.name] ?? schema.default}
                  onChange={(e) =>
                    updateNodeProps(selectedNode.id, {
                      [schema.name]: e.target.value,
                    })
                  }
                  placeholder={schema.placeholder}
                  className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300 outline-none focus:border-indigo-500/50"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 border-t border-white/5 p-4">
        <button
          onClick={() => duplicateNode(selectedNode.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2 text-xs font-medium text-gray-400 transition-colors hover:bg-white/5 hover:text-gray-200"
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicate
        </button>
        <button
          onClick={() => {
            removeNode(selectedNode.id)
            selectNode(null)
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-500/20 py-2 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
      </div>
    </div>
  )
}
