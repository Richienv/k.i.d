import { create } from "zustand"
import type { CSSProperties } from "react"
import type { LayerNode, LayerTree } from "./layer-types"
import {
  findLayer,
  updateLayerInTree,
  removeLayerFromTree,
  insertLayerInTree,
  expandParentLayers,
  createLayerNode,
} from "./layer-utils"

// --- Store Interface ---

interface LayerState {
  // Layer tree data
  layerTree: LayerTree

  // Selection
  selectedLayerId: string | null
  hoveredLayerId: string | null

  // History for undo/redo
  layerHistory: LayerTree[]
  layerHistoryIndex: number

  // Actions: Selection
  selectLayer: (id: string | null) => void
  hoverLayer: (id: string | null) => void

  // Actions: Tree state
  toggleExpand: (id: string) => void
  toggleVisibility: (id: string) => void
  toggleLock: (id: string) => void

  // Actions: Property editing
  updateLayerProperty: (layerId: string, property: string, value: any) => void
  updateLayerStyle: (layerId: string, styles: CSSProperties) => void
  updateLayerLayout: (layerId: string, layout: Partial<LayerNode["layout"]>) => void
  updateLayerText: (layerId: string, text: string) => void

  // Actions: Tree mutations
  addLayer: (parentId: string, layer: LayerNode, index?: number) => void
  removeLayer: (id: string) => void
  reorderLayers: (parentId: string, oldIndex: number, newIndex: number) => void

  // Actions: Bulk
  setLayerTree: (tree: LayerTree) => void
  replaceLayerSubtree: (nodeId: string, newSubtree: LayerNode) => void

  // Actions: History
  undoLayer: () => void
  redoLayer: () => void

  // Computed helpers
  getSelectedLayer: () => LayerNode | null
  getHoveredLayer: () => LayerNode | null
}

// --- Initial empty tree ---

function createEmptyTree(): LayerTree {
  return {
    root: createLayerNode({
      name: "Page",
      type: "container",
      depth: 0,
      isExpanded: true,
    }),
  }
}

// --- Zustand Store ---

export const useLayerStore = create<LayerState>((set, get) => ({
  layerTree: createEmptyTree(),
  selectedLayerId: null,
  hoveredLayerId: null,
  layerHistory: [],
  layerHistoryIndex: -1,

  // --- Selection ---

  selectLayer: (id) => {
    const state = get()
    if (id && state.layerTree.root) {
      // Auto-expand parents when selecting
      const newRoot = expandParentLayers(state.layerTree.root, id)
      set({
        selectedLayerId: id,
        layerTree: { root: newRoot },
      })
    } else {
      set({ selectedLayerId: id })
    }
  },

  hoverLayer: (id) => set({ hoveredLayerId: id }),

  // --- Tree State ---

  toggleExpand: (id) => {
    const state = get()
    const newRoot = updateLayerInTree(state.layerTree.root, id, (layer) => ({
      ...layer,
      isExpanded: !layer.isExpanded,
    }))
    set({ layerTree: { root: newRoot } })
  },

  toggleVisibility: (id) => {
    const state = get()
    const newRoot = updateLayerInTree(state.layerTree.root, id, (layer) => ({
      ...layer,
      isVisible: !layer.isVisible,
    }))
    set({ layerTree: { root: newRoot } })
  },

  toggleLock: (id) => {
    const state = get()
    const newRoot = updateLayerInTree(state.layerTree.root, id, (layer) => ({
      ...layer,
      isLocked: !layer.isLocked,
    }))
    set({ layerTree: { root: newRoot } })
  },

  // --- Property Editing ---

  updateLayerProperty: (layerId, property, value) => {
    const state = get()
    const pushHistory = () => {
      const history = state.layerHistory.slice(0, state.layerHistoryIndex + 1)
      history.push(state.layerTree)
      return { layerHistory: history, layerHistoryIndex: history.length - 1 }
    }

    const newRoot = updateLayerInTree(state.layerTree.root, layerId, (layer) => ({
      ...layer,
      styles: {
        ...layer.styles,
        [property]: value,
      },
    }))

    set({
      layerTree: { root: newRoot },
      ...pushHistory(),
    })
  },

  updateLayerStyle: (layerId, styles) => {
    const state = get()
    const pushHistory = () => {
      const history = state.layerHistory.slice(0, state.layerHistoryIndex + 1)
      history.push(state.layerTree)
      return { layerHistory: history, layerHistoryIndex: history.length - 1 }
    }

    const newRoot = updateLayerInTree(state.layerTree.root, layerId, (layer) => ({
      ...layer,
      styles: { ...layer.styles, ...styles },
    }))

    set({
      layerTree: { root: newRoot },
      ...pushHistory(),
    })
  },

  updateLayerText: (layerId, text) => {
    const state = get()
    const pushHistory = () => {
      const history = state.layerHistory.slice(0, state.layerHistoryIndex + 1)
      history.push(state.layerTree)
      return { layerHistory: history, layerHistoryIndex: history.length - 1 }
    }

    const newRoot = updateLayerInTree(state.layerTree.root, layerId, (layer) => ({
      ...layer,
      textContent: text,
    }))

    set({
      layerTree: { root: newRoot },
      ...pushHistory(),
    })

    // Also update the DOM immediately for real-time preview
    const el = document.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
    if (el) el.textContent = text
  },

  updateLayerLayout: (layerId, layout) => {
    const state = get()
    const pushHistory = () => {
      const history = state.layerHistory.slice(0, state.layerHistoryIndex + 1)
      history.push(state.layerTree)
      return { layerHistory: history, layerHistoryIndex: history.length - 1 }
    }

    const newRoot = updateLayerInTree(state.layerTree.root, layerId, (layer) => ({
      ...layer,
      layout: { ...layer.layout, ...layout },
    }))

    set({
      layerTree: { root: newRoot },
      ...pushHistory(),
    })
  },

  // --- Tree Mutations ---

  addLayer: (parentId, layer, index) => {
    const state = get()
    const pushHistory = () => {
      const history = state.layerHistory.slice(0, state.layerHistoryIndex + 1)
      history.push(state.layerTree)
      return { layerHistory: history, layerHistoryIndex: history.length - 1 }
    }

    const newRoot = insertLayerInTree(state.layerTree.root, parentId, layer, index)
    set({
      layerTree: { root: newRoot },
      selectedLayerId: layer.id,
      ...pushHistory(),
    })
  },

  removeLayer: (id) => {
    const state = get()
    if (id === state.layerTree.root.id) return

    const pushHistory = () => {
      const history = state.layerHistory.slice(0, state.layerHistoryIndex + 1)
      history.push(state.layerTree)
      return { layerHistory: history, layerHistoryIndex: history.length - 1 }
    }

    const newRoot = removeLayerFromTree(state.layerTree.root, id)
    set({
      layerTree: { root: newRoot },
      selectedLayerId: state.selectedLayerId === id ? null : state.selectedLayerId,
      ...pushHistory(),
    })
  },

  reorderLayers: (parentId, oldIndex, newIndex) => {
    const state = get()
    const parent = findLayer(state.layerTree.root, parentId)
    if (!parent || oldIndex === newIndex) return

    const pushHistory = () => {
      const history = state.layerHistory.slice(0, state.layerHistoryIndex + 1)
      history.push(state.layerTree)
      return { layerHistory: history, layerHistoryIndex: history.length - 1 }
    }

    const newChildren = [...parent.children]
    const [moved] = newChildren.splice(oldIndex, 1)
    newChildren.splice(newIndex, 0, moved)

    const newRoot = updateLayerInTree(state.layerTree.root, parentId, (layer) => ({
      ...layer,
      children: newChildren,
    }))

    set({
      layerTree: { root: newRoot },
      ...pushHistory(),
    })
  },

  // --- Bulk ---

  setLayerTree: (tree) => {
    set({
      layerTree: tree,
      selectedLayerId: null,
      hoveredLayerId: null,
      layerHistory: [],
      layerHistoryIndex: -1,
    })
  },

  replaceLayerSubtree: (nodeId, newSubtree) => {
    const state = get()
    // Check if this layer already exists in the tree
    const existing = findLayer(state.layerTree.root, nodeId)
    if (existing) {
      // Replace existing subtree
      console.log('[LayerStore] Replacing existing subtree for', nodeId)
      const newRoot = updateLayerInTree(state.layerTree.root, nodeId, () => newSubtree)
      set({ layerTree: { root: newRoot } })
    } else {
      // New component — add as child of root
      console.log('[LayerStore] Inserting new subtree for', nodeId, 'into root', state.layerTree.root.id, 'root children before:', state.layerTree.root.children.length)
      newSubtree.parentId = state.layerTree.root.id
      const newRoot = insertLayerInTree(state.layerTree.root, state.layerTree.root.id, newSubtree)
      console.log('[LayerStore] Root children after insert:', newRoot.children.length)
      set({ layerTree: { root: newRoot } })
    }
  },

  // --- History ---

  undoLayer: () => {
    const state = get()
    if (state.layerHistoryIndex < 0) return
    const tree = state.layerHistory[state.layerHistoryIndex]
    set({ layerTree: tree, layerHistoryIndex: state.layerHistoryIndex - 1 })
  },

  redoLayer: () => {
    const state = get()
    if (state.layerHistoryIndex >= state.layerHistory.length - 1) return
    const tree = state.layerHistory[state.layerHistoryIndex + 2]
    if (tree) {
      set({ layerTree: tree, layerHistoryIndex: state.layerHistoryIndex + 1 })
    }
  },

  // --- Computed ---

  getSelectedLayer: () => {
    const state = get()
    if (!state.selectedLayerId) return null
    return findLayer(state.layerTree.root, state.selectedLayerId)
  },

  getHoveredLayer: () => {
    const state = get()
    if (!state.hoveredLayerId) return null
    return findLayer(state.layerTree.root, state.hoveredLayerId)
  },
}))
