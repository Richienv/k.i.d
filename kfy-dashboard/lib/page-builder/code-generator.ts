import type { NodeData, PageData } from "./types"
import { componentRegistry } from "./component-registry"

// --- Component code templates ---
// Each function returns the JSX string for a given component with its props inlined.

function escapeStr(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")
}

function q(s: string | undefined): string {
  return `"${escapeStr(s || "")}"`
}

function generateNavbarMinimal(props: Record<string, any>): string {
  const linkArray = typeof props.links === "string" ? props.links.split(",").map((l: string) => l.trim()) : []
  const isDark = props.variant === "dark"
  const isTransparent = props.variant === "transparent"
  const bgClass = isDark
    ? "bg-gray-900 text-white"
    : isTransparent
    ? "bg-transparent text-gray-900"
    : "bg-white text-gray-900 border-b border-gray-100"
  const linkClass = isDark ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"

  const linksJsx = linkArray
    .map(
      (link: string, i: number) =>
        `<a key={${i}} href="#${link.toLowerCase()}" className="text-sm font-medium transition-colors ${linkClass}">${link}</a>`
    )
    .join("\n            ")

  return `      <nav className="${bgClass} flex items-center justify-between px-6 py-4">
        <span className="text-lg font-bold tracking-tight">${props.brandName}</span>
        <div className="hidden sm:flex items-center gap-6">
            ${linksJsx}
            ${props.ctaText ? `<a href="${props.ctaLink}" className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700">${props.ctaText}</a>` : ""}
        </div>
      </nav>`
}

function generateHeroGradient(props: Record<string, any>): string {
  const gradientMap: Record<string, string> = {
    "blue-purple": "from-indigo-600 via-purple-600 to-pink-500",
    "orange-pink": "from-orange-500 via-rose-500 to-pink-500",
    "green-teal": "from-emerald-500 via-teal-500 to-cyan-500",
    dark: "from-gray-900 via-gray-800 to-gray-900",
  }
  const grad = gradientMap[props.gradient] || gradientMap["blue-purple"]
  const align =
    props.textAlign === "left"
      ? "text-left items-start"
      : props.textAlign === "right"
      ? "text-right items-end"
      : "text-center items-center"

  return `      <section className="relative bg-gradient-to-br ${grad} px-6 py-24">
        <div className="mx-auto flex max-w-3xl flex-col ${align}">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            ${props.headline}
          </h1>
          ${props.subheadline ? `<p className="mt-4 max-w-2xl text-lg text-white/80">${props.subheadline}</p>` : ""}
          ${props.ctaText ? `<a href="${props.ctaLink}" className="mt-8 inline-flex rounded-full bg-white px-8 py-3 text-sm font-semibold text-gray-900 shadow-lg transition-all hover:bg-gray-100 hover:shadow-xl">${props.ctaText}</a>` : ""}
        </div>
      </section>`
}

function generateHeroSplit(props: Record<string, any>): string {
  const isRight = props.imagePosition !== "left"
  return `      <section className="bg-white px-6 py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-12 lg:flex-row${!isRight ? " lg:flex-row-reverse" : ""}">
          <div className="flex-1 space-y-6">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl">${props.headline}</h1>
            ${props.subheadline ? `<p className="text-lg text-gray-600">${props.subheadline}</p>` : ""}
            ${props.ctaText ? `<a href="${props.ctaLink}" className="inline-flex rounded-full bg-indigo-600 px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700">${props.ctaText}</a>` : ""}
          </div>
          <div className="flex-1">
            ${
              props.imageUrl
                ? `<img src="${props.imageUrl}" alt="" className="w-full rounded-2xl shadow-2xl" />`
                : `<div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 text-sm text-indigo-400">Your image here</div>`
            }
          </div>
        </div>
      </section>`
}

function generateFeaturesGrid(props: Record<string, any>): string {
  const features = [
    { title: props.feature1Title, desc: props.feature1Desc },
    { title: props.feature2Title, desc: props.feature2Desc },
    { title: props.feature3Title, desc: props.feature3Desc },
  ]
  const cols = props.columns === "2" ? "sm:grid-cols-2" : props.columns === "4" ? "sm:grid-cols-4" : "sm:grid-cols-3"
  const featuresJsx = features
    .map(
      (f, i) => `          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50">
              <svg className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">${f.title}</h3>
            <p className="mt-2 text-sm text-gray-600">${f.desc}</p>
          </div>`
    )
    .join("\n")

  return `      <section className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">${props.headline}</h2>
            ${props.subheadline ? `<p className="mt-3 text-lg text-gray-600">${props.subheadline}</p>` : ""}
          </div>
          <div className="mt-14 grid gap-8 ${cols}">
${featuresJsx}
          </div>
        </div>
      </section>`
}

function generateFeaturesAlternate(props: Record<string, any>): string {
  const steps = [
    { num: "01", title: props.step1Title, desc: props.step1Desc },
    { num: "02", title: props.step2Title, desc: props.step2Desc },
    { num: "03", title: props.step3Title, desc: props.step3Desc },
  ]
  const stepsJsx = steps
    .map(
      (step, i) => `          <div className="flex flex-col items-center gap-8 lg:flex-row${i % 2 === 1 ? " lg:flex-row-reverse" : ""}">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-3xl bg-indigo-50">
              <span className="text-4xl font-black text-indigo-600">${step.num}</span>
            </div>
            <div className="flex-1 text-center lg:text-left">
              <h3 className="text-xl font-bold text-gray-900">${step.title}</h3>
              <p className="mt-2 text-gray-600">${step.desc}</p>
            </div>
          </div>`
    )
    .join("\n")

  return `      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">${props.headline}</h2>
          <div className="mt-16 space-y-16">
${stepsJsx}
          </div>
        </div>
      </section>`
}

function generatePricingSimple(props: Record<string, any>): string {
  const plans = [
    { name: props.plan1Name, price: props.plan1Price, features: props.plan1Features },
    { name: props.plan2Name, price: props.plan2Price, features: props.plan2Features },
    { name: props.plan3Name, price: props.plan3Price, features: props.plan3Features },
  ]
  const highlighted = parseInt(props.highlightedPlan || "2") - 1

  const plansJsx = plans
    .map((plan, i) => {
      const isHighlighted = i === highlighted
      const featureList = typeof plan.features === "string" ? plan.features.split(",").map((f: string) => f.trim()) : []
      const featuresJsx = featureList
        .map(
          (f: string) => `              <li className="flex items-center gap-2 text-sm text-gray-600">
                <svg className="h-4 w-4 shrink-0 text-indigo-600" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                ${f}
              </li>`
        )
        .join("\n")

      return `          <div className="${
        isHighlighted
          ? "relative flex flex-col rounded-2xl border border-indigo-600 bg-white p-8 shadow-xl ring-1 ring-indigo-600"
          : "relative flex flex-col rounded-2xl border border-gray-200 bg-white p-8"
      }">
            ${
              isHighlighted
                ? `<span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-xs font-medium text-white">Most Popular</span>`
                : ""
            }
            <h3 className="text-lg font-semibold text-gray-900">${plan.name}</h3>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-gray-900">${plan.price}</span>
              <span className="text-sm text-gray-500">/month</span>
            </div>
            <ul className="mt-6 flex-1 space-y-3">
${featuresJsx}
            </ul>
            <button className="${
              isHighlighted
                ? "mt-8 w-full rounded-full bg-indigo-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                : "mt-8 w-full rounded-full border border-gray-300 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            }">Get started</button>
          </div>`
    })
    .join("\n")

  return `      <section className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">${props.headline}</h2>
            ${props.subheadline ? `<p className="mt-3 text-lg text-gray-600">${props.subheadline}</p>` : ""}
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-3">
${plansJsx}
          </div>
        </div>
      </section>`
}

function generateCtaBanner(props: Record<string, any>): string {
  const variantStyles: Record<string, string> = {
    gradient: "bg-gradient-to-r from-indigo-600 to-purple-600 text-white",
    dark: "bg-gray-900 text-white",
    light: "bg-gray-50 text-gray-900",
  }
  const style = variantStyles[props.variant] || variantStyles.gradient
  const btnClass =
    props.variant === "light"
      ? "bg-indigo-600 text-white hover:bg-indigo-700"
      : "bg-white text-gray-900 hover:bg-gray-100"

  return `      <section className="${style} px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">${props.headline}</h2>
          ${props.subheadline ? `<p className="mt-3 text-lg opacity-80">${props.subheadline}</p>` : ""}
          ${props.ctaText ? `<a href="${props.ctaLink}" className="mt-8 inline-flex rounded-full px-8 py-3 text-sm font-semibold transition-colors ${btnClass}">${props.ctaText}</a>` : ""}
        </div>
      </section>`
}

function generateCtaCentered(props: Record<string, any>): string {
  return `      <section className="bg-white px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">${props.headline}</h2>
          ${props.description ? `<p className="mt-4 text-lg text-gray-600">${props.description}</p>` : ""}
          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            ${props.ctaText ? `<a href="${props.ctaLink}" className="inline-flex rounded-full bg-indigo-600 px-8 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-indigo-700 hover:shadow-xl">${props.ctaText}</a>` : ""}
            ${props.secondaryText ? `<a href="${props.secondaryLink}" className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900">${props.secondaryText}</a>` : ""}
          </div>
        </div>
      </section>`
}

function generateTestimonialsGrid(props: Record<string, any>): string {
  const testimonials = [
    { quote: props.testimonial1Quote, name: props.testimonial1Name, role: props.testimonial1Role },
    { quote: props.testimonial2Quote, name: props.testimonial2Name, role: props.testimonial2Role },
    { quote: props.testimonial3Quote, name: props.testimonial3Name, role: props.testimonial3Role },
  ]
  const stars = `<div className="mb-3 flex gap-0.5">${[0, 1, 2, 3, 4].map(() => `<svg className="h-4 w-4 fill-amber-400 text-amber-400" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`).join("")}</div>`

  const testimonialsJsx = testimonials
    .map(
      (t) => `          <div className="flex flex-col rounded-2xl border border-gray-100 bg-gray-50 p-6">
            ${stars}
            <p className="flex-1 text-sm leading-relaxed text-gray-700">&ldquo;${t.quote}&rdquo;</p>
            <div className="mt-4 border-t border-gray-200 pt-4">
              <p className="text-sm font-semibold text-gray-900">${t.name}</p>
              <p className="text-xs text-gray-500">${t.role}</p>
            </div>
          </div>`
    )
    .join("\n")

  return `      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">${props.headline}</h2>
          <div className="mt-14 grid gap-8 sm:grid-cols-3">
${testimonialsJsx}
          </div>
        </div>
      </section>`
}

function generateLeadCaptureForm(props: Record<string, any>): string {
  const fieldList = typeof props.fields === "string" ? props.fields.split(",").map((f: string) => f.trim()) : []
  const isCard = props.variant === "card"
  const isInline = props.variant === "inline"

  const fieldLabels: Record<string, string> = {
    name: "Full Name",
    email: "Email Address",
    whatsapp: "WhatsApp Number",
    phone: "Phone Number",
    budget: "Budget Range",
    company: "Company Name",
  }

  if (isInline) {
    return `      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-lg">
          <h2 className="text-2xl font-bold text-gray-900">${props.headline}</h2>
          ${props.subheadline ? `<p className="mt-2 text-sm text-gray-600">${props.subheadline}</p>` : ""}
          <form className="mt-4 flex gap-3" action="/api/leads" method="POST">
            <input type="email" name="email" placeholder="Enter your email" className="flex-1 rounded-full border border-gray-300 px-5 py-2.5 text-sm outline-none focus:border-indigo-500" required />
            <button type="submit" className="rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">${props.submitText}</button>
          </form>
        </div>
      </section>`
  }

  const fieldsJsx = fieldList
    .map(
      (field: string) => `              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700">${fieldLabels[field] || field}</label>
                <input type="${field === "email" ? "email" : "text"}" name="${field}" placeholder="${fieldLabels[field] || field}" className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20" required />
              </div>`
    )
    .join("\n")

  if (isCard) {
    return `      <section className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-lg">
          <form className="rounded-2xl border border-gray-200 bg-white p-8 shadow-lg" action="/api/leads" method="POST">
            <h2 className="text-center text-2xl font-bold text-gray-900">${props.headline}</h2>
            ${props.subheadline ? `<p className="mt-2 text-center text-sm text-gray-600">${props.subheadline}</p>` : ""}
            <div className="mt-6 space-y-4">
${fieldsJsx}
              <button type="submit" className="w-full rounded-full bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700">${props.submitText}</button>
            </div>
          </form>
        </div>
      </section>`
  }

  // minimal
  return `      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-lg text-center">
          <h2 className="text-2xl font-bold text-gray-900">${props.headline}</h2>
          ${props.subheadline ? `<p className="mt-2 text-sm text-gray-600">${props.subheadline}</p>` : ""}
          <form className="mt-6 space-y-3" action="/api/leads" method="POST">
${fieldsJsx}
            <button type="submit" className="w-full rounded-full bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700">${props.submitText}</button>
          </form>
        </div>
      </section>`
}

function generateFooterSimple(props: Record<string, any>): string {
  const linkArray = typeof props.links === "string" ? props.links.split(",").map((l: string) => l.trim()) : []
  const isDark = props.variant === "dark"
  const bgClass = isDark ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"
  const linkClass = isDark ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"
  const taglineClass = isDark ? "text-gray-400" : "text-gray-600"
  const borderClass = isDark ? "border-gray-800 text-gray-500" : "border-gray-200 text-gray-400"

  const linksJsx = linkArray
    .map((link: string, i: number) => `<a key={${i}} href="#" className="text-sm transition-colors ${linkClass}">${link}</a>`)
    .join("\n              ")

  return `      <footer className="${bgClass} px-6 py-12">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <div>
              <span className="text-lg font-bold">${props.brandName}</span>
              ${props.tagline ? `<p className="mt-1 text-sm ${taglineClass}">${props.tagline}</p>` : ""}
            </div>
            <div className="flex flex-wrap gap-6">
              ${linksJsx}
            </div>
          </div>
          ${props.copyright ? `<div className="mt-8 border-t pt-6 text-center text-xs ${borderClass}">${props.copyright}</div>` : ""}
        </div>
      </footer>`
}

function generateSectionDivider(props: Record<string, any>): string {
  const spacingMap: Record<string, string> = { sm: "py-4", md: "py-8", lg: "py-12", xl: "py-20" }
  const py = spacingMap[props.spacing] || spacingMap.md

  if (props.variant === "space") return `      <div className="${py}" />`
  if (props.variant === "dots")
    return `      <div className="flex items-center justify-center ${py}"><div className="flex gap-2"><div className="h-1.5 w-1.5 rounded-full bg-gray-300" /><div className="h-1.5 w-1.5 rounded-full bg-gray-300" /><div className="h-1.5 w-1.5 rounded-full bg-gray-300" /></div></div>`
  if (props.variant === "gradient")
    return `      <div className="${py}"><div className="mx-auto h-px max-w-md bg-gradient-to-r from-transparent via-gray-300 to-transparent" /></div>`
  return `      <div className="${py}"><div className="mx-auto max-w-5xl border-t border-gray-200" /></div>`
}

function generateWhatsappButton(props: Record<string, any>): string {
  const encoded = encodeURIComponent(props.message || "Hi, I'm interested in your services!")
  const phone = (props.phoneNumber || "").replace(/[^0-9]/g, "")
  const href = `https://wa.me/${phone}?text=${encoded}`
  const isFloating = props.position === "floating"

  if (isFloating) {
    return `      <div className="fixed bottom-6 right-6 z-50">
        <a href="${href}" target="_blank" rel="noopener noreferrer" className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-lg transition-transform hover:scale-110" aria-label="Chat on WhatsApp">
          <svg className="h-7 w-7 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        </a>
      </div>`
  }

  const btnClass = props.variant === "outline"
    ? "border-2 border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white"
    : "bg-[#25D366] text-white hover:bg-[#20BD5A]"

  return `      <section className="px-6 py-12">
        <div className="mx-auto flex max-w-lg justify-center">
          <a href="${href}" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 rounded-full px-8 py-4 text-base font-semibold transition-all ${btnClass}">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            ${props.buttonText || "Chat on WhatsApp"}
          </a>
        </div>
      </section>`
}

function generateSocialProof(props: Record<string, any>): string {
  const stats = [
    { value: props.stat1Value, label: props.stat1Label },
    { value: props.stat2Value, label: props.stat2Label },
    { value: props.stat3Value, label: props.stat3Label },
  ].filter((s) => s.value)

  const isDark = props.variant === "dark"
  const bgClass = isDark ? "bg-gray-900 text-white" : "bg-white text-gray-900"
  const valueClass = isDark ? "text-white" : "text-gray-900"
  const labelClass = isDark ? "text-gray-400" : "text-gray-600"
  const headlineClass = isDark ? "text-gray-400" : "text-gray-500"

  const statsJsx = stats
    .map(
      (s) => `          <div className="text-center">
            <div className="text-4xl font-bold tracking-tight ${valueClass}">${s.value}</div>
            <div className="mt-1 text-sm ${labelClass}">${s.label}</div>
          </div>`
    )
    .join("\n")

  return `      <section className="${bgClass} px-6 py-16">
        <div className="mx-auto max-w-4xl">
          ${props.headline ? `<h2 className="text-center text-sm font-medium uppercase tracking-[0.15em] ${headlineClass}">${props.headline}</h2>` : ""}
          <div className="mt-8 grid gap-8 sm:grid-cols-3">
${statsJsx}
          </div>
        </div>
      </section>`
}

// --- Generator map ---

const generators: Record<string, (props: Record<string, any>) => string> = {
  "navbar-minimal": generateNavbarMinimal,
  "hero-gradient": generateHeroGradient,
  "hero-split": generateHeroSplit,
  "features-grid": generateFeaturesGrid,
  "features-alternate": generateFeaturesAlternate,
  "pricing-simple": generatePricingSimple,
  "cta-banner": generateCtaBanner,
  "cta-centered": generateCtaCentered,
  "testimonials-grid": generateTestimonialsGrid,
  "lead-capture-form": generateLeadCaptureForm,
  "footer-simple": generateFooterSimple,
  "section-divider": generateSectionDivider,
  "whatsapp-button": generateWhatsappButton,
  "social-proof": generateSocialProof,
}

// --- Main code generation ---

export function generateNodeJsx(node: NodeData): string {
  const def = componentRegistry[node.componentId]
  if (!def) return `      {/* Unknown component: ${node.componentId} */}`

  const mergedProps = { ...def.defaultProps, ...node.props }
  const generator = generators[node.componentId]
  if (!generator) return `      {/* No code generator for: ${node.componentId} */}`

  return generator(mergedProps)
}

export function generateNextJsPage(pageData: PageData): string {
  const sections = pageData.root.children.map((child) => generateNodeJsx(child)).join("\n\n")
  
  // Safely access meta with defaults
  const meta = pageData.meta || { title: pageData.name || 'Untitled Page', description: '' }
  const title = meta.title || pageData.name || 'Untitled Page'
  const description = meta.description || ''
  const ogImage = meta.ogImage

  return `import type { Metadata } from "next"

export const metadata: Metadata = {
  title: ${q(title)},
  description: ${q(description)},${
    ogImage
      ? `
  openGraph: {
    images: [${q(ogImage)}],
  },`
      : ""
  }
}

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white">
${sections}
    </main>
  )
}
`
}

export function generateLayoutFile(pageData: PageData): string {
  const settings = pageData.settings || { fonts: ["Inter"], colorPalette: {}, globalStyles: {} }
  const fonts = settings.fonts || ["Inter"]
  const primaryFont = fonts[0] || "Inter"
  const fontImport = primaryFont === "Inter" ? "Inter" : primaryFont.replace(/\s/g, "_")
  
  // Safely access meta with defaults
  const meta = pageData.meta || { title: pageData.name || 'Untitled Page', description: '' }
  const title = meta.title || pageData.name || 'Untitled Page'
  const description = meta.description || ''

  return `import type { Metadata } from "next"
import { ${fontImport} } from "next/font/google"
import "./globals.css"

const font = ${fontImport}({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: ${q(title)},
  description: ${q(description)},
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={font.className}>{children}</body>
    </html>
  )
}
`
}

export function generateGlobalsCss(): string {
  return `@tailwind base;
@tailwind components;
@tailwind utilities;
`
}

export function generateTailwindConfig(): string {
  return `import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
export default config
`
}

export function generatePackageJson(pageData: PageData): string {
  const slug = pageData.slug || "landing-page"
  return JSON.stringify(
    {
      name: slug,
      version: "0.1.0",
      private: true,
      scripts: {
        dev: "next dev",
        build: "next build",
        start: "next start",
      },
      dependencies: {
        next: "14.2.0",
        react: "^18",
        "react-dom": "^18",
      },
      devDependencies: {
        typescript: "^5",
        "@types/node": "^20",
        "@types/react": "^18",
        "@types/react-dom": "^18",
        tailwindcss: "^3.4",
        postcss: "^8",
        autoprefixer: "^10",
      },
    },
    null,
    2
  )
}

export function generatePostcssConfig(): string {
  return `module.exports = {
  plugins: {
    "@tailwindcss/postcss": {},
    autoprefixer: {},
  },
}
`
}

export function generateTsConfig(): string {
  return JSON.stringify(
    {
      compilerOptions: {
        target: "es5",
        lib: ["dom", "dom.iterable", "esnext"],
        allowJs: true,
        skipLibCheck: true,
        strict: true,
        noEmit: true,
        esModuleInterop: true,
        module: "esnext",
        moduleResolution: "bundler",
        resolveJsonModule: true,
        isolatedModules: true,
        jsx: "preserve",
        incremental: true,
        plugins: [{ name: "next" }],
        paths: { "@/*": ["./*"] },
      },
      include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
      exclude: ["node_modules"],
    },
    null,
    2
  )
}

// --- Full project export ---
export interface GeneratedFile {
  path: string
  content: string
}

export function generateFullProject(pageData: PageData): GeneratedFile[] {
  return [
    { path: "app/page.tsx", content: generateNextJsPage(pageData) },
    { path: "app/layout.tsx", content: generateLayoutFile(pageData) },
    { path: "app/globals.css", content: generateGlobalsCss() },
    { path: "tailwind.config.ts", content: generateTailwindConfig() },
    { path: "postcss.config.js", content: generatePostcssConfig() },
    { path: "tsconfig.json", content: generateTsConfig() },
    { path: "package.json", content: generatePackageJson(pageData) },
  ]
}
