"use client"

import { ButtonColorful } from "@/components/ui/button-colorful"

export function InstalledWrapper(props: any) {
  // Strip builder-internal props before passing to the real component
  const { __componentId, __nodeId, ...rest } = props
  return <ButtonColorful {...rest} />
}

export { ButtonColorful }
