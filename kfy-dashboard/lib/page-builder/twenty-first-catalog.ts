/**
 * 21st.dev Component Catalog
 *
 * A curated list of 21st.dev components that can be browsed, saved locally,
 * and used with one click in the builder. In production, this would fetch
 * from the 21st.dev API. For now we maintain a local catalog that maps
 * each 21st.dev component to a builder-compatible definition.
 */

export interface TwentyFirstComponent {
  id: string
  name: string
  description: string
  category: string
  author: string
  previewUrl: string
  sourceUrl: string
  tags: string[]
  installCommand: string
  /** Pre-built props schema so the builder can render an editor */
  propsSchema: { name: string; type: string; label: string; default: any; options?: string[] }[]
  defaultProps: Record<string, any>
  /** Whether the user has saved this component locally */
  saved?: boolean
}

export const TWENTY_FIRST_CATALOG: TwentyFirstComponent[] = [
  // ── Hero Sections ──────────────────────────────────────────────
  {
    id: "21-hero-badge",
    name: "Hero with Badge",
    description: "Modern hero with floating badge, gradient text, and dual CTAs",
    category: "hero",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/hero-badge",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/hero-badge",
    tags: ["hero", "badge", "gradient", "cta"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/hero-badge",
    propsSchema: [
      { name: "badge", type: "string", label: "Badge Text", default: "Introducing v2.0" },
      { name: "headline", type: "string", label: "Headline", default: "Build beautiful landing pages in minutes" },
      { name: "subheadline", type: "string", label: "Subheadline", default: "A collection of beautifully crafted components for your next project." },
      { name: "primaryCta", type: "string", label: "Primary CTA", default: "Get Started" },
      { name: "secondaryCta", type: "string", label: "Secondary CTA", default: "Learn More" },
    ],
    defaultProps: {
      badge: "Introducing v2.0",
      headline: "Build beautiful landing pages in minutes",
      subheadline: "A collection of beautifully crafted components for your next project.",
      primaryCta: "Get Started",
      secondaryCta: "Learn More",
    },
  },
  {
    id: "21-hero-video",
    name: "Hero with Video Background",
    description: "Full-width hero with background video and overlay text",
    category: "hero",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/hero-video",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/hero-video",
    tags: ["hero", "video", "fullwidth"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/hero-video",
    propsSchema: [
      { name: "headline", type: "string", label: "Headline", default: "Create Something Amazing" },
      { name: "subheadline", type: "string", label: "Subheadline", default: "The next generation platform for creators" },
      { name: "ctaText", type: "string", label: "CTA Text", default: "Start Free Trial" },
      { name: "videoUrl", type: "url", label: "Video URL", default: "" },
    ],
    defaultProps: {
      headline: "Create Something Amazing",
      subheadline: "The next generation platform for creators",
      ctaText: "Start Free Trial",
      videoUrl: "",
    },
  },
  // ── Bento Grids ────────────────────────────────────────────────
  {
    id: "21-bento-grid",
    name: "Bento Grid",
    description: "Modern bento-style feature grid with varying card sizes",
    category: "features",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/bento-grid",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/bento-grid",
    tags: ["bento", "grid", "features", "cards"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/bento-grid",
    propsSchema: [
      { name: "headline", type: "string", label: "Section Title", default: "Everything you need" },
      { name: "card1Title", type: "string", label: "Card 1 Title", default: "Lightning Fast" },
      { name: "card1Desc", type: "string", label: "Card 1 Desc", default: "Built for speed and performance" },
      { name: "card2Title", type: "string", label: "Card 2 Title", default: "Secure by Default" },
      { name: "card2Desc", type: "string", label: "Card 2 Desc", default: "Enterprise-grade security built in" },
      { name: "card3Title", type: "string", label: "Card 3 Title", default: "Scale Effortlessly" },
      { name: "card3Desc", type: "string", label: "Card 3 Desc", default: "From startup to enterprise" },
    ],
    defaultProps: {
      headline: "Everything you need",
      card1Title: "Lightning Fast",
      card1Desc: "Built for speed and performance",
      card2Title: "Secure by Default",
      card2Desc: "Enterprise-grade security built in",
      card3Title: "Scale Effortlessly",
      card3Desc: "From startup to enterprise",
    },
  },
  // ── Animated Text ──────────────────────────────────────────────
  {
    id: "21-text-reveal",
    name: "Text Reveal Animation",
    description: "Smooth text reveal animation on scroll",
    category: "hero",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/text-reveal",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/text-reveal",
    tags: ["animation", "text", "scroll", "reveal"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/text-reveal",
    propsSchema: [
      { name: "text", type: "string", label: "Reveal Text", default: "Magic UI will change the way you design." },
    ],
    defaultProps: { text: "Magic UI will change the way you design." },
  },
  // ── Marquee ────────────────────────────────────────────────────
  {
    id: "21-marquee",
    name: "Logo Marquee",
    description: "Auto-scrolling logo or testimonial marquee",
    category: "social",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/marquee",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/marquee",
    tags: ["marquee", "logos", "social-proof", "scroll"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/marquee",
    propsSchema: [
      { name: "items", type: "string", label: "Items (comma-separated)", default: "Google,Apple,Microsoft,Amazon,Meta,Netflix" },
      { name: "speed", type: "select", label: "Speed", default: "normal", options: ["slow", "normal", "fast"] },
      { name: "direction", type: "select", label: "Direction", default: "left", options: ["left", "right"] },
    ],
    defaultProps: {
      items: "Google,Apple,Microsoft,Amazon,Meta,Netflix",
      speed: "normal",
      direction: "left",
    },
  },
  // ── Animated Cards ─────────────────────────────────────────────
  {
    id: "21-magic-card",
    name: "Magic Card",
    description: "Interactive card with spotlight gradient effect on hover",
    category: "features",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/magic-card",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/magic-card",
    tags: ["card", "animation", "hover", "gradient"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/magic-card",
    propsSchema: [
      { name: "title", type: "string", label: "Title", default: "Magic Card" },
      { name: "description", type: "string", label: "Description", default: "Hover over this card to see the magic effect" },
      { name: "gradientColor", type: "color", label: "Gradient Color", default: "#6366f1" },
    ],
    defaultProps: {
      title: "Magic Card",
      description: "Hover over this card to see the magic effect",
      gradientColor: "#6366f1",
    },
  },
  // ── Pricing ────────────────────────────────────────────────────
  {
    id: "21-pricing-cards",
    name: "Pricing Cards",
    description: "Animated pricing cards with popular plan highlight",
    category: "pricing",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/pricing-cards",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/pricing-cards",
    tags: ["pricing", "cards", "plans"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/pricing-cards",
    propsSchema: [
      { name: "headline", type: "string", label: "Section Title", default: "Simple, transparent pricing" },
      { name: "plan1Name", type: "string", label: "Plan 1 Name", default: "Starter" },
      { name: "plan1Price", type: "string", label: "Plan 1 Price", default: "$9/mo" },
      { name: "plan2Name", type: "string", label: "Plan 2 Name", default: "Pro" },
      { name: "plan2Price", type: "string", label: "Plan 2 Price", default: "$29/mo" },
      { name: "plan3Name", type: "string", label: "Plan 3 Name", default: "Enterprise" },
      { name: "plan3Price", type: "string", label: "Plan 3 Price", default: "Custom" },
    ],
    defaultProps: {
      headline: "Simple, transparent pricing",
      plan1Name: "Starter",
      plan1Price: "$9/mo",
      plan2Name: "Pro",
      plan2Price: "$29/mo",
      plan3Name: "Enterprise",
      plan3Price: "Custom",
    },
  },
  // ── Testimonials ───────────────────────────────────────────────
  {
    id: "21-testimonial-cards",
    name: "Testimonial Cards",
    description: "Animated testimonial cards with star ratings",
    category: "testimonials",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/testimonial-cards",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/testimonial-cards",
    tags: ["testimonials", "reviews", "cards"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/testimonial-cards",
    propsSchema: [
      { name: "headline", type: "string", label: "Section Title", default: "What our customers say" },
      { name: "t1Quote", type: "string", label: "Quote 1", default: "This product changed everything for our team." },
      { name: "t1Name", type: "string", label: "Name 1", default: "Sarah Johnson" },
      { name: "t1Role", type: "string", label: "Role 1", default: "CEO, TechCorp" },
      { name: "t2Quote", type: "string", label: "Quote 2", default: "Best tool we've ever used. Highly recommend!" },
      { name: "t2Name", type: "string", label: "Name 2", default: "Mike Chen" },
      { name: "t2Role", type: "string", label: "Role 2", default: "CTO, StartupXYZ" },
    ],
    defaultProps: {
      headline: "What our customers say",
      t1Quote: "This product changed everything for our team.",
      t1Name: "Sarah Johnson",
      t1Role: "CEO, TechCorp",
      t2Quote: "Best tool we've ever used. Highly recommend!",
      t2Name: "Mike Chen",
      t2Role: "CTO, StartupXYZ",
    },
  },
  // ── CTA ────────────────────────────────────────────────────────
  {
    id: "21-cta-glow",
    name: "Glowing CTA Section",
    description: "Call-to-action section with animated glow border",
    category: "cta",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/cta-glow",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/cta-glow",
    tags: ["cta", "glow", "animation"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/cta-glow",
    propsSchema: [
      { name: "headline", type: "string", label: "Headline", default: "Ready to get started?" },
      { name: "description", type: "string", label: "Description", default: "Join thousands of happy customers using our platform." },
      { name: "ctaText", type: "string", label: "CTA Text", default: "Start for Free" },
    ],
    defaultProps: {
      headline: "Ready to get started?",
      description: "Join thousands of happy customers using our platform.",
      ctaText: "Start for Free",
    },
  },
  // ── Footer ─────────────────────────────────────────────────────
  {
    id: "21-footer-modern",
    name: "Modern Footer",
    description: "Multi-column footer with newsletter signup",
    category: "footer",
    author: "21st.dev",
    previewUrl: "https://21st.dev/components/footer-modern",
    sourceUrl: "https://github.com/21st-dev/magic-ui/tree/main/registry/footer-modern",
    tags: ["footer", "newsletter", "links"],
    installCommand: "npx shadcn@latest add https://21st.dev/r/footer-modern",
    propsSchema: [
      { name: "brandName", type: "string", label: "Brand Name", default: "Acme Inc" },
      { name: "tagline", type: "string", label: "Tagline", default: "Building the future, one component at a time." },
      { name: "col1Title", type: "string", label: "Column 1 Title", default: "Product" },
      { name: "col2Title", type: "string", label: "Column 2 Title", default: "Company" },
      { name: "col3Title", type: "string", label: "Column 3 Title", default: "Legal" },
    ],
    defaultProps: {
      brandName: "Acme Inc",
      tagline: "Building the future, one component at a time.",
      col1Title: "Product",
      col2Title: "Company",
      col3Title: "Legal",
    },
  },
]

export function getCatalogByCategory(category: string): TwentyFirstComponent[] {
  return TWENTY_FIRST_CATALOG.filter((c) => c.category === category)
}

export function searchCatalog(query: string): TwentyFirstComponent[] {
  const q = query.toLowerCase()
  return TWENTY_FIRST_CATALOG.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.tags.some((t) => t.includes(q))
  )
}
