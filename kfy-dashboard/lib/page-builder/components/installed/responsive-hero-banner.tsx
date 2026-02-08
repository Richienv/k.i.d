"use client"

import ResponsiveHeroBanner from "@/components/ui/responsive-hero-banner"

export function InstalledWrapper(props: any) {
  // Strip builder-internal props before passing to the real component
  const { __componentId, __nodeId, ...rest } = props
  return <ResponsiveHeroBanner {...rest} />
}

export { ResponsiveHeroBanner }
