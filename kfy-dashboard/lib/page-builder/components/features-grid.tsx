"use client"

import { Zap, MousePointerClick, Shield, Star } from "lucide-react"

const iconMap: Record<number, any> = {
  0: Zap,
  1: MousePointerClick,
  2: Shield,
  3: Star,
}

export function FeaturesGrid({
  headline,
  subheadline,
  feature1Title,
  feature1Desc,
  feature2Title,
  feature2Desc,
  feature3Title,
  feature3Desc,
  columns,
  children,
}: any) {
  const features = [
    { title: feature1Title, desc: feature1Desc },
    { title: feature2Title, desc: feature2Desc },
    { title: feature3Title, desc: feature3Desc },
  ]
  const cols = columns === "2" ? "sm:grid-cols-2" : columns === "4" ? "sm:grid-cols-4" : "sm:grid-cols-3"

  return (
    <section className="bg-gray-50 px-6 py-20">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            {headline}
          </h2>
          {subheadline && (
            <p className="mt-3 text-lg text-gray-600">{subheadline}</p>
          )}
        </div>
        <div className={`mt-14 grid gap-8 ${cols}`}>
          {features.map((f, i) => {
            const Icon = iconMap[i] || Zap
            return (
              <div
                key={i}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50">
                  <Icon className="h-5 w-5 text-indigo-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{f.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{f.desc}</p>
              </div>
            )
          })}
        </div>
        {children}
      </div>
    </section>
  )
}
