"use client"

export function CtaCentered({ headline, description, ctaText, ctaLink, secondaryText, secondaryLink, children }: any) {
  return (
    <section className="bg-white px-6 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
          {headline}
        </h2>
        {description && (
          <p className="mt-4 text-lg text-gray-600">{description}</p>
        )}
        <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          {ctaText && (
            <a
              href={ctaLink}
              className="inline-flex rounded-full bg-indigo-600 px-8 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-indigo-700 hover:shadow-xl"
            >
              {ctaText}
            </a>
          )}
          {secondaryText && (
            <a
              href={secondaryLink}
              className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
            >
              {secondaryText}
            </a>
          )}
        </div>
        {children}
      </div>
    </section>
  )
}
