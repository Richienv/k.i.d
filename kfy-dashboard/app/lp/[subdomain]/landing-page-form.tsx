"use client"

import { useState, useCallback } from "react"
import { Loader2, CheckCircle2, MessageCircle, ArrowRight, ChevronLeft } from "lucide-react"

function formatWhatsApp(value: string): string {
  let digits = value.replace(/[^\d+]/g, "")
  if (digits.startsWith("0")) {
    digits = "+62" + digits.slice(1)
  } else if (digits.startsWith("62") && !digits.startsWith("+62")) {
    digits = "+" + digits
  } else if (!digits.startsWith("+") && digits.length > 0) {
    if (!digits.startsWith("62")) {
      digits = "+62" + digits
    }
  }
  return digits
}

function validateWhatsApp(value: string): string | null {
  if (!value) return "WhatsApp number is required"
  const cleaned = value.replace(/[^\d+]/g, "")
  if (!cleaned.startsWith("+62")) return "Must start with +62"
  if (cleaned.length < 12) return "Number too short"
  if (cleaned.length > 15) return "Number too long"
  return null
}

interface LandingPageFormProps {
  clientId: string
  brandName: string
}

export function LandingPageForm({ clientId, brandName }: LandingPageFormProps) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [whatsappError, setWhatsappError] = useState<string | null>(null)

  const handleWhatsAppChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatWhatsApp(e.target.value)
    setWhatsapp(formatted)
    if (formatted.length > 3) {
      setWhatsappError(validateWhatsApp(formatted))
    } else {
      setWhatsappError(null)
    }
  }, [])

  function handleNext() {
    setError(null)
    if (step === 0) {
      if (!name.trim()) {
        setError("Enter your name to continue")
        return
      }
      setStep(1)
    } else if (step === 1) {
      const waErr = validateWhatsApp(whatsapp)
      if (waErr) {
        setWhatsappError(waErr)
        return
      }
      setStep(2)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const res = await fetch("/api/webhooks/lead-capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim() || undefined,
          whatsapp: whatsapp.trim(),
          client_id: clientId,
        }),
      })
      if (!res.ok) throw new Error("Failed to submit")
      setSubmitted(true)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center py-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10">
          <CheckCircle2 className="h-6 w-6 text-amber-400" />
        </div>
        <h3 className="mt-4 font-serif text-xl font-semibold text-white">Thank You!</h3>
        <p className="mt-2 text-sm text-white/50">
          You&apos;ll hear from {brandName} shortly via WhatsApp.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/60">
          <MessageCircle className="h-3.5 w-3.5" />
          Check your WhatsApp
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-md">
      {/* ── Step 0: Name ──────────────────────────────────────────────── */}
      {step === 0 && (
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1.5 pl-5 backdrop-blur-md">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleNext())}
            placeholder="Enter your name..."
            className="flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none"
            autoFocus
          />
          <button
            type="button"
            onClick={handleNext}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0A0A0A] transition-colors hover:bg-white/90"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ── Step 1: WhatsApp ──────────────────────────────────────────── */}
      {step === 1 && (
        <div>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1.5 pl-5 backdrop-blur-md">
            <input
              type="tel"
              value={whatsapp}
              onChange={handleWhatsAppChange}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleNext())}
              placeholder="+62 WhatsApp number..."
              className="flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none"
              autoFocus
            />
            <button
              type="button"
              onClick={handleNext}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0A0A0A] transition-colors hover:bg-white/90"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {whatsappError && (
            <p className="mt-2 text-center text-xs text-red-400">{whatsappError}</p>
          )}
          <button
            type="button"
            onClick={() => setStep(0)}
            className="mt-3 flex items-center gap-1 text-xs text-white/30 transition-colors hover:text-white/50 mx-auto"
          >
            <ChevronLeft className="h-3 w-3" />
            Back
          </button>
        </div>
      )}

      {/* ── Step 2: Email (optional) + Submit ─────────────────────────── */}
      {step === 2 && (
        <div>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1.5 pl-5 backdrop-blur-md">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit(e)}
              placeholder="Email (optional)..."
              className="flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-[#0A0A0A] transition-colors hover:bg-white/90 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Get Started"
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="mt-3 flex items-center gap-1 text-xs text-white/30 transition-colors hover:text-white/50 mx-auto"
          >
            <ChevronLeft className="h-3 w-3" />
            Back
          </button>
        </div>
      )}

      {error && (
        <p className="mt-3 text-center text-xs text-red-400">{error}</p>
      )}

      {/* ── Step Indicators ───────────────────────────────────────────── */}
      <div className="mt-5 flex items-center justify-center gap-1.5">
        {[0, 1, 2].map((s) => (
          <div
            key={s}
            className={`h-1 rounded-full transition-all ${
              s === step ? "w-6 bg-amber-400/60" : s < step ? "w-1.5 bg-white/30" : "w-1.5 bg-white/10"
            }`}
          />
        ))}
      </div>
    </form>
  )
}
