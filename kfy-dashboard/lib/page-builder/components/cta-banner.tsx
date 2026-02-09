"use client"

const variantStyles: Record<string, string> = {
  gradient: "bg-gradient-to-r from-indigo-600 to-purple-600 text-white",
  dark: "bg-gray-900 text-white",
  light: "bg-gray-50 text-gray-900",
}

export function CtaBanner({ headline, subheadline, ctaText, ctaLink, variant, children }: any) {
  const style = variantStyles[variant] || variantStyles.gradient

  return (
    <section className={`px-6 py-20 ${style}`}>
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {headline}
        </h2>
        {subheadline && (
          <p className="mt-3 text-lg opacity-80">{subheadline}</p>
        )}
        {ctaText && (
          <a
            href={ctaLink}
            className={`mt-8 inline-flex rounded-full px-8 py-3 text-sm font-semibold transition-colors ${
              variant === "light"
                ? "bg-indigo-600 text-white hover:bg-indigo-700"
                : "bg-white text-gray-900 hover:bg-gray-100"
            }`}
          >
            {ctaText}
          </a>
        )}
        {children}
      </div>
    </section>
  )
}
