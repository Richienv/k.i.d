"use client"

const gradientMap: Record<string, string> = {
  "blue-purple": "from-indigo-600 via-purple-600 to-pink-500",
  "orange-pink": "from-orange-500 via-rose-500 to-pink-500",
  "green-teal": "from-emerald-500 via-teal-500 to-cyan-500",
  dark: "from-gray-900 via-gray-800 to-gray-900",
}

export function HeroGradient({ headline, subheadline, ctaText, ctaLink, gradient, textAlign, children }: any) {
  const grad = gradientMap[gradient] || gradientMap["blue-purple"]
  const align = textAlign === "left" ? "text-left items-start" : textAlign === "right" ? "text-right items-end" : "text-center items-center"

  return (
    <section className={`relative bg-gradient-to-br ${grad} px-6 py-24`}>
      <div className={`mx-auto flex max-w-3xl flex-col ${align}`}>
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
          {headline}
        </h1>
        {subheadline && (
          <p className="mt-4 max-w-2xl text-lg text-white/80">
            {subheadline}
          </p>
        )}
        {ctaText && (
          <a
            href={ctaLink}
            className="mt-8 inline-flex rounded-full bg-white px-8 py-3 text-sm font-semibold text-gray-900 shadow-lg transition-all hover:bg-gray-100 hover:shadow-xl"
          >
            {ctaText}
          </a>
        )}
        {children}
      </div>
    </section>
  )
}
