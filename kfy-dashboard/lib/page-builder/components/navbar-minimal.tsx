"use client"

export function NavbarMinimal({ brandName, links, ctaText, ctaLink, variant, children }: any) {
  const linkArray = typeof links === "string" ? links.split(",").map((l: string) => l.trim()) : []
  const isDark = variant === "dark"
  const isTransparent = variant === "transparent"

  return (
    <div>
      <nav
        className={`flex items-center justify-between px-6 py-4 ${
          isDark
            ? "bg-gray-900 text-white"
            : isTransparent
            ? "bg-transparent text-gray-900"
            : "bg-white text-gray-900 border-b border-gray-100"
        }`}
      >
        <span className="text-lg font-bold tracking-tight">{brandName}</span>
        <div className="hidden sm:flex items-center gap-6">
          {linkArray.map((link: string, i: number) => (
            <a
              key={i}
              href={`#${link.toLowerCase()}`}
              className={`text-sm font-medium transition-colors ${
                isDark ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {link}
            </a>
          ))}
          {ctaText && (
            <a
              href={ctaLink}
              className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
            >
              {ctaText}
            </a>
          )}
        </div>
      </nav>
      {children}
    </div>
  )
}
