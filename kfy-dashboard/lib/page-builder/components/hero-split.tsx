"use client"

export function HeroSplit({ headline, subheadline, ctaText, ctaLink, imageUrl, imagePosition, children }: any) {
  const isRight = imagePosition !== "left"

  return (
    <section className="bg-white px-6 py-20">
      <div className={`mx-auto flex max-w-6xl flex-col items-center gap-12 lg:flex-row ${!isRight ? "lg:flex-row-reverse" : ""}`}>
        <div className="flex-1 space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl">
            {headline}
          </h1>
          {subheadline && (
            <p className="text-lg text-gray-600">{subheadline}</p>
          )}
          {ctaText && (
            <a
              href={ctaLink}
              className="inline-flex rounded-full bg-indigo-600 px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              {ctaText}
            </a>
          )}
        </div>
        <div className="flex-1">
          {imageUrl ? (
            <img src={imageUrl} alt="" className="w-full rounded-2xl shadow-2xl" />
          ) : (
            <div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 text-sm text-indigo-400">
              Drop an image here
            </div>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}
