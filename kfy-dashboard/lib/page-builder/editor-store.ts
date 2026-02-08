import { create } from "zustand"
import { v4 as uuid } from "uuid"
import type { NodeData, PageData, Viewport, EditorMode, DeviceType } from "./types"
import { componentRegistry } from "./component-registry"

interface EditorState {
  // Page data (single source of truth)
  pageData: PageData

  // UI state
  selectedNodeId: string | null
  hoveredNodeId: string | null
  viewport: Viewport
  mode: EditorMode
  draggedComponentId: string | null

  // History (undo/redo)
  history: PageData[]
  historyIndex: number

  // Actions: Selection
  selectNode: (nodeId: string | null) => void
  hoverNode: (nodeId: string | null) => void

  // Actions: Tree mutations
  addNode: (parentId: string, componentId: string, index?: number) => void
  removeNode: (nodeId: string) => void
  moveNode: (nodeId: string, newParentId: string, index: number) => void
  reorderNodes: (parentId: string, oldIndex: number, newIndex: number) => void
  duplicateNode: (nodeId: string) => void
  updateNodeProps: (nodeId: string, props: Record<string, any>) => void
  updateNodeStyles: (nodeId: string, styles: React.CSSProperties) => void

  // Actions: Viewport
  setViewport: (device: DeviceType) => void
  setMode: (mode: EditorMode) => void

  // Actions: Drag
  setDraggedComponentId: (id: string | null) => void

  // Actions: History
  undo: () => void
  redo: () => void

  // Actions: Import/Export
  exportToJSON: () => string
  importFromJSON: (json: string) => void
  loadPageData: (pageData: PageData) => void
  resetPage: () => void
}

// --- Tree helpers ---

function findNode(root: NodeData, id: string): NodeData | null {
  if (root.id === id) return root
  for (const child of root.children) {
    const found = findNode(child, id)
    if (found) return found
  }
  return null
}

function findParent(root: NodeData, id: string): NodeData | null {
  for (const child of root.children) {
    if (child.id === id) return root
    const found = findParent(child, id)
    if (found) return found
  }
  return null
}

function removeFromTree(root: NodeData, id: string): NodeData {
  return {
    ...root,
    children: root.children
      .filter((c) => c.id !== id)
      .map((c) => removeFromTree(c, id)),
  }
}

function insertIntoTree(
  root: NodeData,
  parentId: string,
  node: NodeData,
  index?: number
): NodeData {
  if (root.id === parentId) {
    const children = [...root.children]
    if (index !== undefined && index >= 0) {
      children.splice(index, 0, node)
    } else {
      children.push(node)
    }
    return { ...root, children }
  }
  return {
    ...root,
    children: root.children.map((c) => insertIntoTree(c, parentId, node, index)),
  }
}

function deepCloneNode(node: NodeData): NodeData {
  return {
    ...node,
    id: uuid(),
    props: { ...node.props },
    styles: { ...node.styles },
    children: node.children.map(deepCloneNode),
  }
}

// --- Default page ---

function createDefaultPage(): PageData {
  return {
    id: uuid(),
    name: "Untitled Page",
    slug: "untitled",
    root: {
      id: "root",
      componentId: "page-layout",
      props: {},
      styles: { minHeight: "100vh", backgroundColor: "#ffffff" },
      children: [],
    },
    meta: {
      title: "My Landing Page",
      description: "Built with KFY Page Builder",
    },
    settings: {
      fonts: ["Inter"],
      colorPalette: {
        primary: "#6366f1",
        secondary: "#f59e0b",
        background: "#ffffff",
        text: "#111827",
      },
      globalStyles: {},
    },
  }
}

// --- Viewport presets ---

const viewportPresets: Record<DeviceType, Viewport> = {
  desktop: { width: 1200, device: "desktop" },
  tablet: { width: 768, device: "tablet" },
  mobile: { width: 375, device: "mobile" },
}

// --- Store ---

export const useEditorStore = create<EditorState>((set, get) => ({
  pageData: createDefaultPage(),
  selectedNodeId: null,
  hoveredNodeId: null,
  viewport: viewportPresets.desktop,
  mode: "edit",
  draggedComponentId: null,
  history: [],
  historyIndex: -1,

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  hoverNode: (nodeId) => set({ hoveredNodeId: nodeId }),

  addNode: (parentId, componentId, index) => {
    const state = get()
    const def = componentRegistry[componentId]
    if (!def) return

    const newNode: NodeData = {
      id: uuid(),
      componentId,
      props: { ...def.defaultProps },
      styles: { ...def.defaultStyles },
      children: [],
    }

    const newRoot = insertIntoTree(state.pageData.root, parentId, newNode, index)
    const newPageData = { ...state.pageData, root: newRoot }

    // Push to history
    const history = state.history.slice(0, state.historyIndex + 1)
    history.push(state.pageData)

    set({
      pageData: newPageData,
      selectedNodeId: newNode.id,
      history,
      historyIndex: history.length - 1,
    })
  },

  removeNode: (nodeId) => {
    const state = get()
    if (nodeId === "root") return

    const newRoot = removeFromTree(state.pageData.root, nodeId)
    const newPageData = { ...state.pageData, root: newRoot }

    const history = state.history.slice(0, state.historyIndex + 1)
    history.push(state.pageData)

    set({
      pageData: newPageData,
      selectedNodeId:
        state.selectedNodeId === nodeId ? null : state.selectedNodeId,
      history,
      historyIndex: history.length - 1,
    })
  },

  moveNode: (nodeId, newParentId, index) => {
    const state = get()
    const node = findNode(state.pageData.root, nodeId)
    if (!node || nodeId === "root") return

    let newRoot = removeFromTree(state.pageData.root, nodeId)
    newRoot = insertIntoTree(newRoot, newParentId, node, index)
    const newPageData = { ...state.pageData, root: newRoot }

    const history = state.history.slice(0, state.historyIndex + 1)
    history.push(state.pageData)

    set({
      pageData: newPageData,
      history,
      historyIndex: history.length - 1,
    })
  },

  reorderNodes: (parentId, oldIndex, newIndex) => {
    const state = get()
    const parent = findNode(state.pageData.root, parentId)
    if (!parent || oldIndex === newIndex) return

    const newChildren = [...parent.children]
    const [moved] = newChildren.splice(oldIndex, 1)
    newChildren.splice(newIndex, 0, moved)

    function updateInTree(node: NodeData): NodeData {
      if (node.id === parentId) {
        return { ...node, children: newChildren }
      }
      return { ...node, children: node.children.map(updateInTree) }
    }

    const newRoot = updateInTree(state.pageData.root)
    const newPageData = { ...state.pageData, root: newRoot }

    const history = state.history.slice(0, state.historyIndex + 1)
    history.push(state.pageData)

    set({
      pageData: newPageData,
      history,
      historyIndex: history.length - 1,
    })
  },

  duplicateNode: (nodeId) => {
    const state = get()
    const node = findNode(state.pageData.root, nodeId)
    const parent = findParent(state.pageData.root, nodeId)
    if (!node || !parent) return

    const clone = deepCloneNode(node)
    const idx = parent.children.findIndex((c) => c.id === nodeId)
    const newRoot = insertIntoTree(
      state.pageData.root,
      parent.id,
      clone,
      idx + 1
    )
    const newPageData = { ...state.pageData, root: newRoot }

    const history = state.history.slice(0, state.historyIndex + 1)
    history.push(state.pageData)

    set({
      pageData: newPageData,
      selectedNodeId: clone.id,
      history,
      historyIndex: history.length - 1,
    })
  },

  updateNodeProps: (nodeId, props) => {
    const state = get()

    function updateInTree(node: NodeData): NodeData {
      if (node.id === nodeId) {
        return { ...node, props: { ...node.props, ...props } }
      }
      return { ...node, children: node.children.map(updateInTree) }
    }

    const newRoot = updateInTree(state.pageData.root)
    set({ pageData: { ...state.pageData, root: newRoot } })
  },

  updateNodeStyles: (nodeId, styles) => {
    const state = get()

    function updateInTree(node: NodeData): NodeData {
      if (node.id === nodeId) {
        return { ...node, styles: { ...node.styles, ...styles } }
      }
      return { ...node, children: node.children.map(updateInTree) }
    }

    const newRoot = updateInTree(state.pageData.root)
    set({ pageData: { ...state.pageData, root: newRoot } })
  },

  setViewport: (device) => set({ viewport: viewportPresets[device] }),
  setMode: (mode) => set({ mode }),
  setDraggedComponentId: (id) => set({ draggedComponentId: id }),

  undo: () => {
    const state = get()
    if (state.historyIndex < 0) return
    const pageData = state.history[state.historyIndex]
    set({ pageData, historyIndex: state.historyIndex - 1 })
  },

  redo: () => {
    const state = get()
    if (state.historyIndex >= state.history.length - 1) return
    const pageData = state.history[state.historyIndex + 2]
    if (pageData) {
      set({ pageData, historyIndex: state.historyIndex + 1 })
    }
  },

  exportToJSON: () => JSON.stringify(get().pageData, null, 2),

  importFromJSON: (json) => {
    try {
      const pageData = JSON.parse(json) as PageData
      set({ pageData, selectedNodeId: null, history: [], historyIndex: -1 })
    } catch {
      console.error("Invalid JSON")
    }
  },

  loadPageData: (pageData) => {
    const history = get().history.slice(0, get().historyIndex + 1)
    history.push(get().pageData)
    set({ pageData, selectedNodeId: null, history, historyIndex: history.length - 1 })
  },

  resetPage: () => {
    set({
      pageData: createDefaultPage(),
      selectedNodeId: null,
      hoveredNodeId: null,
      history: [],
      historyIndex: -1,
    })
  },
}))
