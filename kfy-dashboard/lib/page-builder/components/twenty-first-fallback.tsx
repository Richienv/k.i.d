"use client"

import { componentRegistry } from "../component-registry"

/**
 * Generic renderer for 21st.dev catalog components.
 * Renders a styled preview based on the component's props and category.
 * In production, this would load the actual 21st.dev component code.
 */
export function TwentyFirstFallback(props: any) {
  const { __componentId, ...rest } = props
  const def = __componentId ? componentRegistry[__componentId] : null

  // Hero-style components
  if (def?.category === "hero" || rest.headline) {
    return (
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-800 to-indigo-900 px-6 py-24 text-center text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.15),transparent_70%)]" />
        <div className="relative mx-auto max-w-3xl">
          {rest.badge && (
            <span className="mb-4 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-300">
              {rest.badge}
            </span>
          )}
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            {rest.headline || rest.text || def?.name || "21st.dev Component"}
          </h1>
          {rest.subheadline && (
            <p className="mx-auto mt-4 max-w-xl text-lg text-gray-300">{rest.subheadline}</p>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {rest.primaryCta && (
              <button className="rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700">
                {rest.primaryCta}
              </button>
            )}
            {rest.secondaryCta && (
              <button className="rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10">
                {rest.secondaryCta}
              </button>
            )}
            {rest.ctaText && !rest.primaryCta && (
              <button className="rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700">
                {rest.ctaText}
              </button>
            )}
          </div>
        </div>
        <div className="absolute bottom-2 right-4 rounded bg-indigo-500/20 px-2 py-0.5 text-[9px] font-medium text-indigo-300">
          21st.dev
        </div>
      </section>
    )
  }

  // Features / Bento-style
  if (def?.category === "features") {
    const cards = [
      { title: rest.card1Title || rest.title, desc: rest.card1Desc || rest.description },
      { title: rest.card2Title, desc: rest.card2Desc },
      { title: rest.card3Title, desc: rest.card3Desc },
    ].filter((c) => c.title)

    return (
      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-5xl">
          {rest.headline && (
            <h2 className="mb-10 text-center text-3xl font-bold text-gray-900">{rest.headline}</h2>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card, i) => (
              <div
                key={i}
                className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-6 transition-shadow hover:shadow-lg"
              >
                <div className="mb-3 h-8 w-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                  {i + 1}
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{card.title}</h3>
                {card.desc && <p className="mt-2 text-sm text-gray-600">{card.desc}</p>}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-center">
          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[9px] font-medium text-indigo-400">21st.dev</span>
        </div>
      </section>
    )
  }

  // Social / Marquee-style
  if (def?.category === "social" || rest.items) {
    const items = typeof rest.items === "string" ? rest.items.split(",").map((s: string) => s.trim()) : []
    return (
      <section className="overflow-hidden bg-gray-50 px-6 py-12">
        <div className="mx-auto max-w-5xl">
          <div className="flex animate-[scroll_20s_linear_infinite] items-center gap-12">
            {[...items, ...items].map((item: string, i: number) => (
              <span key={i} className="shrink-0 text-xl font-semibold text-gray-300">{item}</span>
            ))}
          </div>
        </div>
        <div className="mt-4 text-center">
          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[9px] font-medium text-indigo-400">21st.dev</span>
        </div>
      </section>
    )
  }

  // Pricing
  if (def?.category === "pricing") {
    const plans = [
      { name: rest.plan1Name, price: rest.plan1Price },
      { name: rest.plan2Name, price: rest.plan2Price },
      { name: rest.plan3Name, price: rest.plan3Price },
    ].filter((p) => p.name)

    return (
      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-4xl">
          {rest.headline && (
            <h2 className="mb-10 text-center text-3xl font-bold text-gray-900">{rest.headline}</h2>
          )}
          <div className="grid gap-6 sm:grid-cols-3">
            {plans.map((plan, i) => (
              <div key={i} className={`rounded-2xl border p-6 text-center ${i === 1 ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/30' : 'border-gray-200'}`}>
                <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
                <div className="mt-3 text-3xl font-bold text-gray-900">{plan.price}</div>
                <button className={`mt-6 w-full rounded-full py-2.5 text-sm font-semibold ${i === 1 ? 'bg-indigo-600 text-white' : 'border border-gray-300 text-gray-700'}`}>
                  Get Started
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-center">
          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[9px] font-medium text-indigo-400">21st.dev</span>
        </div>
      </section>
    )
  }

  // Testimonials
  if (def?.category === "testimonials") {
    const testimonials = [
      { quote: rest.t1Quote, name: rest.t1Name, role: rest.t1Role },
      { quote: rest.t2Quote, name: rest.t2Name, role: rest.t2Role },
    ].filter((t) => t.quote)

    return (
      <section className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-4xl">
          {rest.headline && (
            <h2 className="mb-10 text-center text-3xl font-bold text-gray-900">{rest.headline}</h2>
          )}
          <div className="grid gap-6 sm:grid-cols-2">
            {testimonials.map((t, i) => (
              <div key={i} className="rounded-2xl border border-gray-200 bg-white p-6">
                <div className="mb-3 flex gap-0.5 text-amber-400">{'★★★★★'}</div>
                <p className="text-sm text-gray-700 italic">"{t.quote}"</p>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                  {t.role && <p className="text-xs text-gray-500">{t.role}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-center">
          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[9px] font-medium text-indigo-400">21st.dev</span>
        </div>
      </section>
    )
  }

  // CTA
  if (def?.category === "cta") {
    return (
      <section className="relative overflow-hidden bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-20">
        <div className="absolute inset-0 rounded-lg" style={{ background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.1), transparent 70%)' }} />
        <div className="relative mx-auto max-w-2xl text-center text-white">
          <h2 className="text-3xl font-bold">{rest.headline || "Ready to get started?"}</h2>
          {rest.description && <p className="mt-3 text-lg text-indigo-100">{rest.description}</p>}
          {rest.ctaText && (
            <button className="mt-8 rounded-full bg-white px-8 py-3 text-sm font-semibold text-indigo-600 transition-colors hover:bg-indigo-50">
              {rest.ctaText}
            </button>
          )}
        </div>
        <div className="absolute bottom-2 right-4 rounded bg-white/10 px-2 py-0.5 text-[9px] font-medium text-white/60">
          21st.dev
        </div>
      </section>
    )
  }

  // Footer
  if (def?.category === "footer") {
    return (
      <footer className="bg-gray-900 px-6 py-12 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-8 sm:grid-cols-4">
            <div className="sm:col-span-1">
              <span className="text-lg font-bold">{rest.brandName || "Brand"}</span>
              {rest.tagline && <p className="mt-2 text-sm text-gray-400">{rest.tagline}</p>}
            </div>
            {[rest.col1Title, rest.col2Title, rest.col3Title].filter(Boolean).map((title: string, i: number) => (
              <div key={i}>
                <h4 className="text-sm font-semibold text-gray-300">{title}</h4>
                <ul className="mt-3 space-y-2 text-sm text-gray-500">
                  <li>Link 1</li><li>Link 2</li><li>Link 3</li>
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-right">
          <span className="rounded bg-white/10 px-2 py-0.5 text-[9px] font-medium text-gray-500">21st.dev</span>
        </div>
      </footer>
    )
  }

  // Generic fallback
  return (
    <section className="border border-dashed border-indigo-300 bg-indigo-50/50 px-6 py-16 text-center">
      <p className="text-sm font-medium text-indigo-600">{def?.name || "21st.dev Component"}</p>
      <p className="mt-1 text-xs text-indigo-400">
        {rest.headline || rest.text || "Component preview — edit props in the right panel"}
      </p>
      <span className="mt-3 inline-block rounded bg-indigo-100 px-2 py-0.5 text-[9px] font-medium text-indigo-500">
        Powered by 21st.dev
      </span>
    </section>
  )
}
