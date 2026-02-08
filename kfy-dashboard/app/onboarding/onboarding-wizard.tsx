"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Check, ArrowRight, Sparkles } from "lucide-react"

interface FormData {
  brandName: string
  email: string
  whatsappNumber: string
  offerDescription: string
  botTone: "friendly" | "professional"
  bookingLink: string
}

export function OnboardingWizard() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [deploying, setDeploying] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    brandName: "",
    email: "",
    whatsappNumber: "",
    offerDescription: "",
    botTone: "friendly",
    bookingLink: "",
  })

  const updateField = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const canContinueStep1 = formData.brandName.trim() && formData.offerDescription.trim()
  const canContinueStep2 = formData.email.trim()

  async function handleDeploy() {
    setDeploying(true)
    try {
      const res = await fetch("/api/deploy/one-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!res.ok) throw new Error("Deployment failed")

      const json = await res.json()
      router.push(`/onboarding/${json.data.jobId}`)
    } catch (error) {
      console.error("Deploy error:", error)
      setDeploying(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-foreground" strokeWidth={1.5} />
            <span className="text-xs font-medium">KFY Deployment Engine</span>
          </div>
          <h1 className="font-serif text-4xl font-bold tracking-tight">
            Set up your lead generation machine
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Deploy OpenClaw + Landing Page in 2 minutes
          </p>
        </div>

        {/* Progress */}
        <div className="mb-8 flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                  s === step
                    ? "bg-foreground text-background"
                    : s < step
                    ? "bg-foreground/20 text-foreground"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {s < step ? <Check className="h-3.5 w-3.5" /> : s}
              </div>
              {s < 3 && (
                <div
                  className={`h-px w-16 transition-colors ${
                    s < step ? "bg-foreground/40" : "bg-border/40"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Form Card */}
        <div className="rounded-xl border border-border/60 bg-card p-8">
          {/* Step 1: Brand Identity */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold">
                  Step 1: Brand Identity
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tell us about your business
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Your Name/Brand <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.brandName}
                  onChange={(e) => updateField("brandName", e.target.value)}
                  placeholder="Sarah's Coaching"
                  className="w-full rounded-md border border-border/60 bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground/40"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  What do you offer? <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.offerDescription}
                  onChange={(e) => updateField("offerDescription", e.target.value)}
                  placeholder="Business coaching for creators"
                  rows={3}
                  className="w-full resize-none rounded-md border border-border/60 bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground/40"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Bot Style</label>
                <div className="flex gap-3">
                  {[
                    { value: "friendly", label: "Friendly" },
                    { value: "professional", label: "Professional" },
                  ].map((tone) => (
                    <button
                      key={tone.value}
                      onClick={() => updateField("botTone", tone.value)}
                      className={`flex-1 rounded-md border py-2.5 text-sm font-medium transition-colors ${
                        formData.botTone === tone.value
                          ? "border-foreground bg-foreground text-background"
                          : "border-border/60 bg-background hover:border-foreground/40"
                      }`}
                    >
                      {tone.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setStep(2)}
                disabled={!canContinueStep1}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 font-medium text-background transition-opacity disabled:opacity-50"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 2: Connect Channels */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold">
                  Step 2: Connect Channels
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  How should we reach your leads?
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Your Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="sarah@example.com"
                  className="w-full rounded-md border border-border/60 bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground/40"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  WhatsApp Number (Optional)
                </label>
                <input
                  type="tel"
                  value={formData.whatsappNumber}
                  onChange={(e) => updateField("whatsappNumber", e.target.value)}
                  placeholder="+62 812-3456-7890"
                  className="w-full rounded-md border border-border/60 bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground/40"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  We'll help you verify this later
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Booking Link (Optional)
                </label>
                <input
                  type="url"
                  value={formData.bookingLink}
                  onChange={(e) => updateField("bookingLink", e.target.value)}
                  placeholder="https://calendly.com/your-name"
                  className="w-full rounded-md border border-border/60 bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground/40"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 rounded-full border border-border/60 px-6 py-3 font-medium transition-colors hover:bg-secondary"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!canContinueStep2}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 font-medium text-background transition-opacity disabled:opacity-50"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Review & Deploy */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold">
                  Step 3: Review & Deploy
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Everything looks good? Let's launch!
                </p>
              </div>

              <div className="space-y-3 rounded-lg border border-border/40 bg-secondary/30 p-4">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm">
                    <span className="font-medium">Bot Personality:</span>{" "}
                    {formData.botTone === "friendly" ? "Friendly" : "Professional"} Coach
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm">
                    <span className="font-medium">Channels:</span> Gmail
                    {formData.whatsappNumber && " + WhatsApp"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm">
                    <span className="font-medium">Landing Page:</span>{" "}
                    {formData.brandName
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, "-")
                      .replace(/-+/g, "-")}
                    .kidforyou.id
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200/60 bg-amber-50 p-4">
                <p className="text-xs text-amber-900">
                  <span className="font-medium">Estimated Time:</span> 90 seconds. You'll see
                  real-time progress on the next screen.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  disabled={deploying}
                  className="flex-1 rounded-full border border-border/60 px-6 py-3 font-medium transition-colors hover:bg-secondary disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  onClick={handleDeploy}
                  disabled={deploying}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 font-medium text-background transition-opacity disabled:opacity-50"
                >
                  {deploying ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Deploying...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Deploy My System 🚀
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          By deploying, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  )
}
