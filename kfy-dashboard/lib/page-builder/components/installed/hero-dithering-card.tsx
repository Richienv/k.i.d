"use client"

import { CTASection } from "@/components/ui/hero-dithering-card"

export function InstalledWrapper(props: any) {
  // Strip builder-internal props before passing to the real component
  const { __componentId, __nodeId, ...rest } = props
  return <CTASection {...rest} />
}

export { CTASection }
