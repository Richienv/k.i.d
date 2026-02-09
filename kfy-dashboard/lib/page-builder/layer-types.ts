import type { CSSProperties } from "react"

// --- Layer Types ---

export type LayerType =
  | "container"   // div, section — can have children
  | "text"        // p, h1, span — text content
  | "image"       // img
  | "component"   // React component (Button, Card, etc.)
  | "input"       // form elements
  | "link"        // a tags

// --- Layer Node ---

export interface LayerNode {
  id: string
  name: string
  type: LayerType

  // Hierarchy
  parentId: string | null
  children: LayerNode[]
  depth: number

  // Visual properties
  styles: CSSProperties
  layout: LayoutProperties

  // Content (for text/button layers)
  textContent?: string

  // Code mapping
  componentId?: string          // If it maps to a registry component
  nodeId?: string               // Reference to the NodeData id
  domSelector?: string          // CSS selector path for DOM targeting

  // State
  isSelected: boolean
  isExpanded: boolean
  isVisible: boolean
  isLocked: boolean
}

// --- Layout Properties ---

export interface LayoutProperties {
  display: "flex" | "grid" | "block" | "inline" | "inline-flex" | "inline-block" | "none"
  direction: "row" | "column" | "row-reverse" | "column-reverse"
  justifyContent: "start" | "center" | "end" | "space-between" | "space-around" | "space-evenly"
  alignItems: "start" | "center" | "end" | "stretch" | "baseline"
  gap: number
  wrap: "nowrap" | "wrap" | "wrap-reverse"
  // Grid-specific
  gridTemplateColumns?: string
  gridTemplateRows?: string
}

// --- Layer Tree ---

export interface LayerTree {
  root: LayerNode
}

// --- Spacing ---

export interface SpacingValue {
  top: number
  right: number
  bottom: number
  left: number
}

// --- Dimension ---

export interface DimensionValue {
  value: number | "auto"
  unit: "px" | "%" | "vw" | "vh" | "auto" | "rem" | "em"
}

// --- Property Schema Types ---

export type PropertyFieldType =
  | "toggle"
  | "number"
  | "number-with-slider"
  | "text"
  | "textarea"
  | "color"
  | "select"
  | "spacing"
  | "dimension"
  | "direction-picker"
  | "align-picker"
  | "font-picker"
  | "image-upload"

export interface PropertyDef {
  name: string
  label?: string
  type: PropertyFieldType
  default: any
  options?: string[]
  unit?: string
  min?: number
  max?: number
  showWhen?: Record<string, any>  // Conditional visibility
}

export interface PropertySection {
  category: string
  properties: PropertyDef[]
}

export type PropertySchemaMap = Record<LayerType, PropertySection[]>

// --- Default Layout ---

export const DEFAULT_LAYOUT: LayoutProperties = {
  display: "flex",
  direction: "column",
  justifyContent: "start",
  alignItems: "stretch",
  gap: 0,
  wrap: "nowrap",
}

// --- Default Spacing ---

export const DEFAULT_SPACING: SpacingValue = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
}
