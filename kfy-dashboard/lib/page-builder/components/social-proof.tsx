"use client"

export function SocialProof({ headline, stat1Value, stat1Label, stat2Value, stat2Label, stat3Value, stat3Label, variant, children }: any) {
  const stats = [
    { value: stat1Value, label: stat1Label },
    { value: stat2Value, label: stat2Label },
    { value: stat3Value, label: stat3Label },
  ].filter((s) => s.value)

  const isDark = variant === "dark"

  return (
    <section className={`px-6 py-16 ${isDark ? "bg-gray-900 text-white" : "bg-white text-gray-900"}`}>
      <div className="mx-auto max-w-4xl">
        {headline && (
          <h2 className={`text-center text-sm font-medium uppercase tracking-[0.15em] ${isDark ? "text-gray-400" : "text-gray-500"}`}>
            {headline}
          </h2>
        )}
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <div className={`text-4xl font-bold tracking-tight ${isDark ? "text-white" : "text-gray-900"}`}>
                {stat.value}
              </div>
              <div className={`mt-1 text-sm ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
        {children}
      </div>
    </section>
  )
}
