"use client"

export function FooterSimple({ brandName, tagline, links, copyright, variant, children }: any) {
  const linkArray = typeof links === "string" ? links.split(",").map((l: string) => l.trim()) : []
  const isDark = variant === "dark"

  return (
    <footer className={`px-6 py-12 ${isDark ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <div>
            <span className="text-lg font-bold">{brandName}</span>
            {tagline && (
              <p className={`mt-1 text-sm ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                {tagline}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-6">
            {linkArray.map((link: string, i: number) => (
              <a
                key={i}
                href="#"
                className={`text-sm transition-colors ${
                  isDark ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {link}
              </a>
            ))}
          </div>
        </div>
        {copyright && (
          <div className={`mt-8 border-t pt-6 text-center text-xs ${
            isDark ? "border-gray-800 text-gray-500" : "border-gray-200 text-gray-400"
          }`}>
            {copyright}
          </div>
        )}
        {children}
      </div>
    </footer>
  )
}
