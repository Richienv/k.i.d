"use client"

import { CardStack } from "@/components/ui/card-stack"

export function InstalledWrapper(props: any) {
  // Strip builder-internal props before passing to the real component
  const { __componentId, __nodeId, ...rest } = props
  return <CardStack {...rest} />
}

export { CardStack }
