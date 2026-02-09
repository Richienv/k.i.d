"use client"

import { ShaderAnimation } from "@/components/ui/shader-animation"

export function InstalledWrapper(props: any) {
  const { __componentId, __nodeId, ...rest } = props
  return <ShaderAnimation {...rest} />
}

export { ShaderAnimation }
