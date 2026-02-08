"use client"

import { useState } from "react"
import { Check, Sparkles, Zap, Crown, Building2, ArrowRight, Loader2 } from "lucide-react"

const plans = [
  {
    id: "starter",
    name: "Starter",
    description: "Perfect for solo creators and small businesses",
    monthlyPrice: 29,
    yearlyPrice: 290,
    savings: 58,
    features: [
      "1 AI Bot Instance",
      "WhatsApp Integration",
      "Email Integration",
      "Basic Landing Page",
      "Lead Qualification",
      "100 Leads/Month",
      "Standard Support",
    ],
    cta: "Get Started",
    popular: false,
    icon: Zap,
  },
  {
    id: "growth",
    name: "Growth",
    description: "For growing businesses with higher lead volume",
    monthlyPrice: 79,
    yearlyPrice: 790,
    savings: 158,
    features: [
      "3 AI Bot Instances",
      "WhatsApp + Instagram",
      "Priority Email Support",
      "Custom Landing Pages",
      "Advanced Qualification",
      "500 Leads/Month",
      "Priority Support",
      "Analytics Dashboard",
    ],
    cta: "Start Growing",
    popular: true,
    icon: Crown,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "For agencies and large teams",
    monthlyPrice: 199,
    yearlyPrice: 1990,
    savings: 398,
    features: [
      "Unlimited AI Bots",
      "All Channels Supported",
      "Dedicated Account Manager",
      "White-label Options",
      "Custom Integrations",
      "Unlimited Leads",
      "24/7 Priority Support",
      "API Access",
      "Team Management",
    ],
    cta: "Contact Sales",
    popular: false,
    icon: Building2,
  },
]

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly")
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubscribe(planId: string) {
    setSelectedPlan(planId)
    setIsLoading(true)
    
    // Redirect to onboarding with plan selection
    window.location.href = `/onboarding?plan=${planId}&cycle=${billingCycle}`
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/60">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-1.5">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="text-xs font-medium">Simple Pricing</span>
            </div>
            <h1 className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">
              Deploy OpenClaw in Minutes.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              One-click deployment with yearly subscriptions. No hidden fees.
            </p>
          </div>

          {/* Billing Toggle */}
          <div className="mt-8 flex items-center justify-center gap-4">
            <span
              className={`text-sm font-medium ${
                billingCycle === "monthly" ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              Monthly
            </span>
            <button
              onClick={() =>
                setBillingCycle(billingCycle === "monthly" ? "yearly" : "monthly")
              }
              className="relative h-7 w-12 rounded-full bg-foreground/10 transition-colors"
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-foreground transition-transform ${
                  billingCycle === "yearly" ? "left-6" : "left-1"
                }`}
              />
            </button>
            <span
              className={`text-sm font-medium ${
                billingCycle === "yearly" ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              Yearly
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-600">
              Save up to 20%
            </span>
          </div>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-xl border bg-card p-6 ${
                plan.popular
                  ? "border-foreground/20 shadow-lg"
                  : "border-border/60"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-lg bg-secondary p-2">
                  <plan.icon className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold">{plan.name}</h3>
                  <p className="text-xs text-muted-foreground">{plan.description}</p>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold">
                    ${billingCycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    /{billingCycle === "monthly" ? "month" : "year"}
                  </span>
                </div>
                {billingCycle === "yearly" && (
                  <p className="mt-1 text-xs text-emerald-600">
                    Save ${plan.savings}/year
                  </p>
                )}
              </div>

              <ul className="mb-6 space-y-3">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={2} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.id)}
                disabled={isLoading && selectedPlan === plan.id}
                className={`flex w-full items-center justify-center gap-2 rounded-full py-3 font-medium transition-colors ${
                  plan.popular
                    ? "bg-foreground text-background hover:bg-foreground/90"
                    : "border border-border/60 hover:bg-secondary"
                } disabled:opacity-50`}
              >
                {isLoading && selectedPlan === plan.id ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    {plan.cta}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Trust Badges */}
        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground">
            Trusted by 100+ businesses • 30-day money-back guarantee • Cancel anytime
          </p>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="border-t border-border/60 bg-secondary/30">
        <div className="mx-auto max-w-3xl px-6 py-12">
          <h2 className="mb-8 text-center font-serif text-2xl font-semibold">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {[
              {
                q: "What's included in the deployment?",
                a: "We deploy a complete OpenClaw instance with AI bot, WhatsApp integration, custom landing page, and real-time analytics. Everything is ready to capture and qualify leads.",
              },
              {
                q: "How does the yearly subscription work?",
                a: "You pay once per year for your chosen plan. This includes hosting, maintenance, and all platform updates. We'll remind you 30 days before renewal.",
              },
              {
                q: "Can I upgrade my plan later?",
                a: "Yes! You can upgrade at any time. We'll prorate the difference based on your current billing cycle.",
              },
              {
                q: "What happens after deployment?",
                a: "You get access to your dedicated dashboard where you can monitor bot activity, view leads, manage conversations, and customize your bot's behavior.",
              },
              {
                q: "Do I need technical knowledge?",
                a: "Not at all. Our one-click deployment handles all the technical setup. You just provide your business details and we handle the rest.",
              },
            ].map((faq, i) => (
              <div key={i} className="rounded-lg border border-border/60 bg-card p-4">
                <h3 className="font-medium">{faq.q}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
