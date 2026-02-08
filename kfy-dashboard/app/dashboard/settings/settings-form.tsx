"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Save, Loader2 } from "lucide-react"

interface SettingsFormProps {
  clientId: string
  brandName: string
  businessEmail: string
  bookingLink: string
  botTone: string
  offerDescription: string
  botMode: string
  qualificationThreshold: string
}

export function SettingsForm({
  clientId,
  brandName: initialBrandName,
  businessEmail: initialEmail,
  bookingLink: initialBookingLink,
  botTone: initialTone,
  offerDescription: initialOffer,
  botMode: initialBotMode,
  qualificationThreshold: initialThreshold,
}: SettingsFormProps) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [brandName, setBrandName] = useState(initialBrandName)
  const [businessEmail, setBusinessEmail] = useState(initialEmail)
  const [bookingLink, setBookingLink] = useState(initialBookingLink)
  const [botTone, setBotTone] = useState(initialTone)
  const [offerDescription, setOfferDescription] = useState(initialOffer)
  const [botMode, setBotMode] = useState(initialBotMode)
  const [threshold, setThreshold] = useState(initialThreshold)

  async function handleSave() {
    setSaving(true)
    setSaved(false)

    try {
      await fetch(`/api/clients/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName,
          businessEmail,
          bookingLink,
          botTone,
          offerDescription,
        }),
      })

      const settingsToSave = [
        { key: "bot_mode", value: botMode },
        { key: "qualification_threshold", value: threshold },
      ]

      for (const setting of settingsToSave) {
        await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: clientId,
            key: setting.key,
            value: setting.value,
          }),
        })
      }

      setSaved(true)
      router.refresh()
      setTimeout(() => setSaved(false), 3000)
    } catch (error) {
      console.error("Failed to save settings:", error)
    } finally {
      setSaving(false)
    }
  }

  const inputClass = "w-full rounded-md border border-border/60 bg-background px-3 py-2 text-sm placeholder-muted-foreground outline-none focus:border-foreground/30"

  return (
    <div className="space-y-5">
      {/* Brand & Offer */}
      <div className="rounded-lg border border-border/60 bg-card p-5">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Brand & Offer</h3>
        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Brand Name</label>
            <input className={inputClass} value={brandName} onChange={(e) => setBrandName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Business Email</label>
            <input className={inputClass} type="email" value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Booking Link</label>
            <input className={inputClass} value={bookingLink} onChange={(e) => setBookingLink(e.target.value)} placeholder="https://calendly.com/..." />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Offer Description</label>
            <textarea className={`${inputClass} resize-none`} value={offerDescription} onChange={(e) => setOfferDescription(e.target.value)} rows={3} placeholder="Describe what you offer..." />
          </div>
        </div>
      </div>

      {/* Bot Configuration */}
      <div className="rounded-lg border border-border/60 bg-card p-5">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Bot Configuration</h3>
        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Bot Tone</label>
            <div className="flex gap-2">
              {["friendly", "professional", "luxury"].map((tone) => (
                <button
                  key={tone}
                  onClick={() => setBotTone(tone)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-medium capitalize transition-colors ${
                    botTone === tone
                      ? "bg-foreground text-background"
                      : "border border-border/60 text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Bot Mode</label>
            <div className="flex gap-2">
              {[
                { value: "autopilot", label: "Autopilot" },
                { value: "approval", label: "Approval" },
              ].map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => setBotMode(mode.value)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-colors ${
                    botMode === mode.value
                      ? "bg-foreground text-background"
                      : "border border-border/60 text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Qualification Threshold</label>
            <input className={inputClass} type="number" min="0" max="100" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
            <p className="mt-1 text-[10px] text-muted-foreground">
              Leads scoring ≥ this value are marked qualified.
            </p>
          </div>
        </div>
      </div>

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-colors hover:bg-foreground/90 disabled:opacity-40"
      >
        {saving ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Saving...
          </>
        ) : saved ? (
          "Saved"
        ) : (
          <>
            <Save className="h-3.5 w-3.5" />
            Save Settings
          </>
        )}
      </button>
    </div>
  )
}
