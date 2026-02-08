"use client"

import type { PageData, NodeData } from "@/lib/page-builder/types"
import { componentRenderers } from "@/lib/page-builder/components"
import { componentRegistry } from "@/lib/page-builder/component-registry"
import { TwentyFirstFallback } from "@/lib/page-builder/components/twenty-first-fallback"

function RenderNode({ node }: { node: NodeData }) {
  const BuiltinComponent = componentRenderers[node.componentId]
  const Component = BuiltinComponent || (node.componentId.startsWith("21-") ? TwentyFirstFallback : null)
  const def = componentRegistry[node.componentId]

  if (!Component) return null

  const mergedProps = { ...(def?.defaultProps || {}), ...node.props }
  const renderProps = Component === TwentyFirstFallback
    ? { ...mergedProps, __componentId: node.componentId }
    : mergedProps

  return <Component {...renderProps} />
}

export function BuilderPageRenderer({ pageData }: { pageData: PageData }) {
  return (
    <main className="min-h-screen bg-white">
      {pageData.root.children.map((child) => (
        <RenderNode key={child.id} node={child} />
      ))}
    </main>
  )
}
