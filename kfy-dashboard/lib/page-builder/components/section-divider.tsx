"use client"

const spacingMap: Record<string, string> = {
  sm: "py-4",
  md: "py-8",
  lg: "py-12",
  xl: "py-20",
}

export function SectionDivider({ variant, spacing }: any) {
  const py = spacingMap[spacing] || spacingMap.md

  if (variant === "space") {
    return <div className={py} />
  }

  if (variant === "dots") {
    return (
      <div className={`flex items-center justify-center ${py}`}>
        <div className="flex gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-gray-300" />
          <div className="h-1.5 w-1.5 rounded-full bg-gray-300" />
          <div className="h-1.5 w-1.5 rounded-full bg-gray-300" />
        </div>
      </div>
    )
  }

  if (variant === "gradient") {
    return (
      <div className={py}>
        <div className="mx-auto h-px max-w-md bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
      </div>
    )
  }

  return (
    <div className={py}>
      <div className="mx-auto max-w-5xl border-t border-gray-200" />
    </div>
  )
}
