import type { CSSProperties } from "react"

// --- Prop Schema ---
export type PropType =
  | "string"
  | "richtext"
  | "number"
  | "boolean"
  | "url"
  | "color"
  | "select"
  | "multiselect"
  | "image"

export interface PropSchema {
  name: string
  type: PropType
  label: string
  default: any
  required?: boolean
  options?: string[]
  placeholder?: string
  group?: string
  min?: number
  max?: number
  step?: number
}

// --- Component Registry ---
export type ComponentCategory =
  | "layout"
  | "hero"
  | "features"
  | "pricing"
  | "cta"
  | "form"
  | "testimonials"
  | "footer"
  | "navbar"
  | "social"
  | "button"
  | "card"
  | "input"
  | "modal"
  | "animation"
  | "primitives"
  | "other"

export interface ComponentDefinition {
  id: string
  name: string
  description: string
  category: ComponentCategory
  icon: string
  source: "builtin" | "21st.dev" | "custom"
  propsSchema: PropSchema[]
  defaultProps: Record<string, any>
  defaultStyles: CSSProperties
  isContainer: boolean
  allowedParents?: string[]
  allowedChildren?: string[]
}

// --- JSON Tree ---
export interface NodeData {
  id: string
  componentId: string
  props: Record<string, any>
  styles: CSSProperties
  children: NodeData[]
  locked?: boolean
  hidden?: boolean
}

export interface PageMeta {
  title: string
  description: string
  ogImage?: string
  favicon?: string
}

export interface PageSettings {
  fonts: string[]
  colorPalette: Record<string, string>
  globalStyles: CSSProperties
}

export interface PageData {
  id: string
  name: string
  slug: string
  root: NodeData
  meta: PageMeta
  settings: PageSettings
}

// --- Editor State ---
export type DeviceType = "desktop" | "tablet" | "mobile"

export interface Viewport {
  width: number
  device: DeviceType
}

export type EditorMode = "edit" | "preview"
