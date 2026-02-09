"use client"

import { Check } from "lucide-react"

export function PricingSimple({
  headline,
  subheadline,
  plan1Name,
  plan1Price,
  plan1Features,
  plan2Name,
  plan2Price,
  plan2Features,
  plan3Name,
  plan3Price,
  plan3Features,
  highlightedPlan,
  children,
}: any) {
  const plans = [
    { name: plan1Name, price: plan1Price, features: plan1Features },
    { name: plan2Name, price: plan2Price, features: plan2Features },
    { name: plan3Name, price: plan3Price, features: plan3Features },
  ]
  const highlighted = parseInt(highlightedPlan || "2") - 1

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
        <div className="mt-14 grid gap-6 sm:grid-cols-3">
          {plans.map((plan, i) => {
            const isHighlighted = i === highlighted
            const featureList =
              typeof plan.features === "string"
                ? plan.features.split(",").map((f: string) => f.trim())
                : []

            return (
              <div
                key={i}
                className={`relative flex flex-col rounded-2xl border p-8 ${
                  isHighlighted
                    ? "border-indigo-600 bg-white shadow-xl ring-1 ring-indigo-600"
                    : "border-gray-200 bg-white"
                }`}
              >
                {isHighlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-xs font-medium text-white">
                    Most Popular
                  </span>
                )}
                <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-sm text-gray-500">/month</span>
                </div>
                <ul className="mt-6 flex-1 space-y-3">
                  {featureList.map((f: string, j: number) => (
                    <li key={j} className="flex items-center gap-2 text-sm text-gray-600">
                      <Check className="h-4 w-4 shrink-0 text-indigo-600" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  className={`mt-8 w-full rounded-full py-2.5 text-sm font-semibold transition-colors ${
                    isHighlighted
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Get started
                </button>
              </div>
            )
          })}
        </div>
        {children}
      </div>
    </section>
  )
}
