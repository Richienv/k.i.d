"use client"

export function FeaturesAlternate({
  headline,
  step1Title,
  step1Desc,
  step2Title,
  step2Desc,
  step3Title,
  step3Desc,
  children,
}: any) {
  const steps = [
    { num: "01", title: step1Title, desc: step1Desc },
    { num: "02", title: step2Title, desc: step2Desc },
    { num: "03", title: step3Title, desc: step3Desc },
  ]

  return (
    <section className="bg-white px-6 py-20">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
          {headline}
        </h2>
        <div className="mt-16 space-y-16">
          {steps.map((step, i) => (
            <div
              key={i}
              className={`flex flex-col items-center gap-8 lg:flex-row ${
                i % 2 === 1 ? "lg:flex-row-reverse" : ""
              }`}
            >
              <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-3xl bg-indigo-50">
                <span className="text-4xl font-black text-indigo-600">
                  {step.num}
                </span>
              </div>
              <div className="flex-1 text-center lg:text-left">
                <h3 className="text-xl font-bold text-gray-900">{step.title}</h3>
                <p className="mt-2 text-gray-600">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
        {children}
      </div>
    </section>
  )
}
