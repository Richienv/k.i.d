import { create } from "zustand"
import type { NodeData, PageData, Viewport, EditorMode, DeviceType } from "./types"
import { componentRegistry } from "./component-registry"

// Use built-in crypto.randomUUID() instead of uuid package (turbopack resolution issue with uuid v13)
const uuid = () => crypto.randomUUID()

interface EditorState {
  // Page data (single source of truth)
  pageData: PageData

  // UI state
  selectedNodeId: string | null
  hoveredNodeId: string | null
  viewport: Viewport
  mode: EditorMode
  draggedComponentId: string | null
  lastActiveContainerId: string | null

  // History (undo/redo)
  history: PageData[]
  historyIndex: number

  // Actions: Selection
  selectNode: (nodeId: string | null) => void
  hoverNode: (nodeId: string | null) => void

  // Actions: Tree mutations
  addNode: (parentId: string, componentId: string, index?: number) => void
  addNodeSmart: (componentId: string) => void
  removeNode: (nodeId: string) => void
  moveNode: (nodeId: string, newParentId: string, index: number) => void
  reorderNodes: (parentId: string, oldIndex: number, newIndex: number) => void
  duplicateNode: (nodeId: string) => void
  updateNodeProps: (nodeId: string, props: Record<string, any>) => void
  updateNodeStyles: (nodeId: string, styles: React.CSSProperties) => void

  setPageName: (name: string) => void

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

  // DOM mutations for installed 21st.dev sections
  // Tracks hidden layers and custom ordering per node
  domMutations: Record<string, { hiddenLayers: string[]; layerOrder: Record<string, string[]> }>
  hideInstalledLayer: (nodeId: string, layerId: string) => void
  unhideInstalledLayer: (nodeId: string, layerId: string) => void
  reorderInstalledLayer: (nodeId: string, layerId: string, direction: 'up' | 'down') => void
  getDomMutations: (nodeId: string) => { hiddenLayers: string[]; layerOrder: Record<string, string[]> } | null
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

function isContainer(componentId: string): boolean {
  const def = componentRegistry[componentId]
  return def?.isContainer || false
}

function isSectionComponent(componentId: string): boolean {
  // Section-like components that can hold other components
  const sectionCategories = ['hero', 'features', 'pricing', 'cta', 'testimonials', 'footer', 'navbar', 'social', 'form']
  const def = componentRegistry[componentId]
  if (!def) return false
  return sectionCategories.includes(def.category) || def.isContainer
}

function findNearestContainer(root: NodeData, preferredId?: string | null, componentToAdd?: string): string {
  // Strategy:
  // - Section-level components (hero, cta, pricing, etc.) ALWAYS go to root as siblings
  // - Non-section components go into the nearest section/container
  
  // Check if the component being added is a section-level component
  const addingSection = componentToAdd ? isSectionComponent(componentToAdd) : false
  
  // Sections always go to root
  if (addingSection) {
    return root.id
  }
  
  // For non-section components, find the best container
  if (preferredId) {
    const node = findNode(root, preferredId)
    if (node) {
      // If selected node is a section/container, insert into it
      if (isSectionComponent(node.componentId) || isContainer(node.componentId)) {
        return node.id
      }
      // Otherwise find its parent container
      const parent = findParent(root, node.id)
      if (parent && parent.id !== root.id) {
        return parent.id
      }
    }
  }
  
  // Find the last section component to insert into
  function findLastSection(node: NodeData): NodeData | null {
    let lastSection: NodeData | null = null
    for (const child of node.children) {
      if (isSectionComponent(child.componentId)) {
        lastSection = child
      }
    }
    return lastSection
  }
  
  const lastSection = findLastSection(root)
  // If there's a section, insert into it; otherwise go to root
  return lastSection?.id || root.id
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

function slugify(input: string): string {
  const s = (input || "").trim().toLowerCase()
  const slug = s
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
  return slug || "untitled"
}

// --- Store ---

export const useEditorStore = create<EditorState>((set, get) => ({
  pageData: createDefaultPage(),
  selectedNodeId: null,
  hoveredNodeId: null,
  viewport: { device: "desktop", width: 1920, height: 1080, zoom: 1 },
  mode: "edit",
  draggedComponentId: null,
  lastActiveContainerId: null,
  history: [],
  historyIndex: -1,

  setPageName: (name) => {
    const state = get()
    const nextName = (name || "").trim() || "Untitled Page"

    const prevName = state.pageData.name
    const prevSlug = state.pageData.slug
    const prevDerivedSlug = slugify(prevName)
    const nextDerivedSlug = slugify(nextName)
    const shouldUpdateSlug = !prevSlug || prevSlug === "untitled" || prevSlug === prevDerivedSlug

    const newPageData: PageData = {
      ...state.pageData,
      name: nextName,
      slug: shouldUpdateSlug ? nextDerivedSlug : prevSlug,
    }

    const history = state.history.slice(0, state.historyIndex + 1)
    history.push(state.pageData)

    set({
      pageData: newPageData,
      history,
      historyIndex: history.length - 1,
    })
  },

  selectNode: (nodeId) => {
    set({ selectedNodeId: nodeId })
    // Update lastActiveContainer when selecting a section/container
    if (nodeId) {
      const state = get()
      const node = findNode(state.pageData.root, nodeId)
      if (node && (isSectionComponent(node.componentId) || isContainer(node.componentId))) {
        set({ lastActiveContainerId: nodeId })
      }
    }
  },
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

  addNodeSmart: (componentId) => {
    // Smart insertion: find the best parent container
    const state = get()
    const bestParent = findNearestContainer(
      state.pageData.root,
      state.hoveredNodeId || state.selectedNodeId || state.lastActiveContainerId,
      componentId
    )
    get().addNode(bestParent, componentId)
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
      domMutations: {},
    })
  },

  // --- DOM mutations for installed sections ---
  domMutations: {},

  hideInstalledLayer: (nodeId, layerId) => {
    const mutations = { ...get().domMutations }
    const nodeMut = mutations[nodeId] || { hiddenLayers: [], layerOrder: {} }
    if (!nodeMut.hiddenLayers.includes(layerId)) {
      nodeMut.hiddenLayers = [...nodeMut.hiddenLayers, layerId]
    }
    mutations[nodeId] = nodeMut
    set({ domMutations: mutations })

    // Also hide the DOM element immediately
    const el = document.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
    if (el) el.style.display = 'none'
  },

  unhideInstalledLayer: (nodeId, layerId) => {
    const mutations = { ...get().domMutations }
    const nodeMut = mutations[nodeId]
    if (!nodeMut) return
    nodeMut.hiddenLayers = nodeMut.hiddenLayers.filter(id => id !== layerId)
    mutations[nodeId] = nodeMut
    set({ domMutations: mutations })

    const el = document.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
    if (el) el.style.display = ''
  },

  reorderInstalledLayer: (nodeId, layerId, direction) => {
    const el = document.querySelector(`[data-layer-id="${layerId}"]`) as HTMLElement
    if (!el || !el.parentElement) return

    const parent = el.parentElement
    const siblings = Array.from(parent.children) as HTMLElement[]
    const idx = siblings.indexOf(el)

    if (direction === 'up' && idx > 0) {
      parent.insertBefore(el, siblings[idx - 1])
    } else if (direction === 'down' && idx < siblings.length - 1) {
      const next = siblings[idx + 1]
      if (next.nextSibling) {
        parent.insertBefore(el, next.nextSibling)
      } else {
        parent.appendChild(el)
      }
    }

    // Store the new order for persistence across re-renders
    const mutations = { ...get().domMutations }
    const nodeMut = mutations[nodeId] || { hiddenLayers: [], layerOrder: {} }
    const parentLayerId = parent.getAttribute('data-layer-id') || '__root'
    const newOrder = Array.from(parent.children)
      .map(c => (c as HTMLElement).getAttribute('data-layer-id'))
      .filter(Boolean) as string[]
    nodeMut.layerOrder = { ...nodeMut.layerOrder, [parentLayerId]: newOrder }
    mutations[nodeId] = nodeMut
    set({ domMutations: mutations })
  },

  getDomMutations: (nodeId) => {
    return get().domMutations[nodeId] || null
  },
}))
