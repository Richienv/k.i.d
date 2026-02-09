"use client"

import { Star } from "lucide-react"

export function TestimonialsGrid({
  headline,
  testimonial1Quote,
  testimonial1Name,
  testimonial1Role,
  testimonial2Quote,
  testimonial2Name,
  testimonial2Role,
  testimonial3Quote,
  testimonial3Name,
  testimonial3Role,
  children,
}: any) {
  const testimonials = [
    { quote: testimonial1Quote, name: testimonial1Name, role: testimonial1Role },
    { quote: testimonial2Quote, name: testimonial2Name, role: testimonial2Role },
    { quote: testimonial3Quote, name: testimonial3Name, role: testimonial3Role },
  ]

  return (
    <section className="bg-white px-6 py-20">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
          {headline}
        </h2>
        <div className="mt-14 grid gap-8 sm:grid-cols-3">
          {testimonials.map((t, i) => (
            <div
              key={i}
              className="flex flex-col rounded-2xl border border-gray-100 bg-gray-50 p-6"
            >
              <div className="mb-3 flex gap-0.5">
                {[...Array(5)].map((_, s) => (
                  <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="flex-1 text-sm leading-relaxed text-gray-700">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="mt-4 border-t border-gray-200 pt-4">
                <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                <p className="text-xs text-gray-500">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
        {children}
      </div>
    </section>
  )
}
