import type { LayerNode, LayerType, LayoutProperties } from "./layer-types"

function uuid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// --- Tree Traversal ---

export function findLayer(root: LayerNode, id: string): LayerNode | null {
  if (root.id === id) return root
  for (const child of root.children) {
    const found = findLayer(child, id)
    if (found) return found
  }
  return null
}

export function findLayerParent(root: LayerNode, id: string): LayerNode | null {
  for (const child of root.children) {
    if (child.id === id) return root
    const found = findLayerParent(child, id)
    if (found) return found
  }
  return null
}

// --- Tree Mutation ---

export function updateLayerInTree(
  root: LayerNode,
  targetId: string,
  updater: (layer: LayerNode) => LayerNode
): LayerNode {
  if (root.id === targetId) {
    return updater(root)
  }
  return {
    ...root,
    children: root.children.map((child) => updateLayerInTree(child, targetId, updater)),
  }
}

export function removeLayerFromTree(root: LayerNode, id: string): LayerNode {
  return {
    ...root,
    children: root.children
      .filter((c) => c.id !== id)
      .map((c) => removeLayerFromTree(c, id)),
  }
}

export function insertLayerInTree(
  root: LayerNode,
  parentId: string,
  layer: LayerNode,
  index?: number
): LayerNode {
  if (root.id === parentId) {
    const children = [...root.children]
    if (index !== undefined && index >= 0) {
      children.splice(index, 0, layer)
    } else {
      children.push(layer)
    }
    return { ...root, children }
  }
  return {
    ...root,
    children: root.children.map((c) => insertLayerInTree(c, parentId, layer, index)),
  }
}

// --- Layer Creation ---

export function createLayerNode(
  overrides: Partial<LayerNode> & { name: string; type: LayerType }
): LayerNode {
  return {
    id: uuid(),
    parentId: null,
    children: [],
    depth: 0,
    styles: {},
    layout: {
      display: "flex",
      direction: "column",
      justifyContent: "start",
      alignItems: "stretch",
      gap: 0,
      wrap: "nowrap",
    },
    isSelected: false,
    isExpanded: true,
    isVisible: true,
    isLocked: false,
    ...overrides,
  }
}

// --- DOM → Layer Tree Builder ---

const TAG_TO_LAYER_TYPE: Record<string, LayerType> = {
  div: "container",
  section: "container",
  main: "container",
  article: "container",
  aside: "container",
  header: "container",
  footer: "container",
  nav: "container",
  form: "container",
  ul: "container",
  ol: "container",
  li: "container",
  p: "text",
  h1: "text",
  h2: "text",
  h3: "text",
  h4: "text",
  h5: "text",
  h6: "text",
  span: "text",
  label: "text",
  strong: "text",
  em: "text",
  img: "image",
  svg: "image",
  input: "input",
  textarea: "input",
  select: "input",
  button: "component",
  a: "link",
}

function getLayerTypeFromTag(tagName: string): LayerType {
  return TAG_TO_LAYER_TYPE[tagName.toLowerCase()] || "container"
}

function getLayerNameFromElement(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase()
  // Use text content for text elements (truncated)
  if (["p", "h1", "h2", "h3", "h4", "h5", "h6", "span", "label", "button", "a"].includes(tag)) {
    const text = el.textContent?.trim().slice(0, 30)
    if (text) return text.length === 30 ? `${text}...` : text
  }
  // Use class name or tag
  if (el.className && typeof el.className === "string") {
    const firstClass = el.className.split(" ")[0]
    if (firstClass && firstClass.length < 30) return `${tag}.${firstClass}`
  }
  return tag
}

function extractLayoutFromElement(el: HTMLElement): LayoutProperties {
  const computed = window.getComputedStyle(el)
  const display = computed.display as LayoutProperties["display"]
  return {
    display: ["flex", "grid", "block", "inline", "inline-flex", "inline-block", "none"].includes(display)
      ? display as LayoutProperties["display"]
      : "block",
    direction: (computed.flexDirection as LayoutProperties["direction"]) || "column",
    justifyContent: (computed.justifyContent?.replace("flex-", "") as LayoutProperties["justifyContent"]) || "start",
    alignItems: (computed.alignItems?.replace("flex-", "") as LayoutProperties["alignItems"]) || "stretch",
    gap: parseFloat(computed.gap) || 0,
    wrap: (computed.flexWrap as LayoutProperties["wrap"]) || "nowrap",
    gridTemplateColumns: computed.gridTemplateColumns !== "none" ? computed.gridTemplateColumns : undefined,
    gridTemplateRows: computed.gridTemplateRows !== "none" ? computed.gridTemplateRows : undefined,
  }
}

function extractStylesFromElement(el: HTMLElement): React.CSSProperties {
  const computed = window.getComputedStyle(el)
  const styles: Record<string, any> = {}

  // Only capture non-default values
  const props = [
    "backgroundColor", "color", "fontSize", "fontWeight", "fontFamily",
    "lineHeight", "letterSpacing", "textAlign", "padding", "margin",
    "borderRadius", "borderWidth", "borderColor", "borderStyle",
    "width", "height", "minWidth", "maxWidth", "minHeight", "maxHeight",
    "opacity", "boxShadow", "overflow", "cursor",
  ]

  for (const prop of props) {
    const camelProp = prop as keyof CSSStyleDeclaration
    const value = computed.getPropertyValue(
      prop.replace(/([A-Z])/g, "-$1").toLowerCase()
    )
    if (value && value !== "none" && value !== "normal" && value !== "auto" && value !== "0px") {
      styles[prop] = value
    }
  }

  return styles as React.CSSProperties
}

/**
 * Build a LayerNode tree from a DOM element.
 * Recursively walks children, assigning layer IDs.
 * Max depth prevents infinite recursion.
 */
export function buildLayerTreeFromDOM(
  el: HTMLElement,
  parentId: string | null = null,
  depth: number = 0,
  maxDepth: number = 10,
  nodeId?: string,
  componentId?: string
): LayerNode {
  const id = uuid()
  const tag = el.tagName.toLowerCase()
  const layerType = getLayerTypeFromTag(tag)

  // Set data-layer-id on child DOM elements for click detection
  // Skip depth 0 — the caller sets the root layer ID manually
  if (depth > 0) {
    el.setAttribute("data-layer-id", id)
  }

  const children: LayerNode[] = []
  if (depth < maxDepth) {
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i] as HTMLElement
      if (child.nodeType === 1) {
        // Skip script, style, svg internals
        const childTag = child.tagName.toLowerCase()
        if (["script", "style", "noscript"].includes(childTag)) continue
        // Skip SVG children (treat SVG as a single image layer)
        if (tag === "svg") continue

        children.push(
          buildLayerTreeFromDOM(child, id, depth + 1, maxDepth)
        )
      }
    }
  }

  // Capture text content for text-type layers
  const textLayers = ["text", "link", "component"]
  const textContent = textLayers.includes(layerType) && children.length === 0
    ? el.textContent?.trim() || undefined
    : undefined

  return {
    id,
    name: getLayerNameFromElement(el),
    type: layerType,
    parentId,
    children,
    depth,
    styles: extractStylesFromElement(el),
    layout: extractLayoutFromElement(el),
    textContent,
    componentId: depth === 0 ? componentId : undefined,
    nodeId: depth === 0 ? nodeId : undefined,
    domSelector: buildSelectorPath(el),
    isSelected: false,
    isExpanded: depth < 2, // Auto-expand first 2 levels
    isVisible: true,
    isLocked: false,
  }
}

// --- Selector Path ---

function buildSelectorPath(el: HTMLElement): string {
  const parts: string[] = []
  let current: HTMLElement | null = el
  while (current && current !== document.body) {
    const tag = current.tagName.toLowerCase()
    const layerId = current.getAttribute("data-layer-id")
    if (layerId) {
      parts.unshift(`[data-layer-id="${layerId}"]`)
      break
    }
    const parentEl: HTMLElement | null = current.parentElement
    if (parentEl) {
      const siblings = Array.from(parentEl.children).filter(
        (c: Element) => c.tagName === current!.tagName
      )
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1
        parts.unshift(`${tag}:nth-of-type(${index})`)
      } else {
        parts.unshift(tag)
      }
    } else {
      parts.unshift(tag)
    }
    current = parentEl
  }
  return parts.join(" > ")
}

// --- Flatten Tree (for search/filter) ---

export function flattenLayerTree(root: LayerNode): LayerNode[] {
  const result: LayerNode[] = [root]
  for (const child of root.children) {
    result.push(...flattenLayerTree(child))
  }
  return result
}

// --- Collect all layer IDs ---

export function getAllLayerIds(root: LayerNode): string[] {
  return flattenLayerTree(root).map((l) => l.id)
}

// --- Expand parents of a target layer ---

export function expandParentLayers(root: LayerNode, targetId: string): LayerNode {
  // Find path to target
  const path = findPathToLayer(root, targetId)
  if (!path) return root

  let updated = root
  for (const id of path) {
    if (id !== targetId) {
      updated = updateLayerInTree(updated, id, (layer) => ({
        ...layer,
        isExpanded: true,
      }))
    }
  }
  return updated
}

function findPathToLayer(root: LayerNode, targetId: string, path: string[] = []): string[] | null {
  const currentPath = [...path, root.id]
  if (root.id === targetId) return currentPath
  for (const child of root.children) {
    const found = findPathToLayer(child, targetId, currentPath)
    if (found) return found
  }
  return null
}
