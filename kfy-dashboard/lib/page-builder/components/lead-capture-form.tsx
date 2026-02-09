"use client"

import { useState, FormEvent } from "react"

export function LeadCaptureForm({ headline, subheadline, fields, submitText, successMessage, variant, children }: any) {
  const fieldList = typeof fields === "string" ? fields.split(",").map((f: string) => f.trim()) : []
  const isCard = variant === "card"
  const isInline = variant === "inline"
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle")
  const [message, setMessage] = useState("")

  const fieldLabels: Record<string, string> = {
    name: "Full Name",
    email: "Email Address",
    whatsapp: "WhatsApp Number",
    phone: "Phone Number",
    budget: "Budget Range",
    company: "Company Name",
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus("submitting")
    setMessage("")

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        setStatus("error")
        setMessage(data.error || "Something went wrong")
        return
      }

      setStatus("success")
      setMessage(data.message || successMessage || "Thank you! We will contact you soon.")
      setFormData({})
    } catch (error: any) {
      setStatus("error")
      setMessage(error.message || "Network error. Please try again.")
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <section className={`px-6 py-20 ${isCard ? "bg-gray-50" : "bg-white"}`}>
      <div className="mx-auto max-w-lg">
        {isCard ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-lg">
            <h2 className="text-center text-2xl font-bold text-gray-900">{headline}</h2>
            {subheadline && (
              <p className="mt-2 text-center text-sm text-gray-600">{subheadline}</p>
            )}
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {status === "success" ? (
                <div className="rounded-lg bg-emerald-50 p-4 text-center text-sm text-emerald-700">{message}</div>
              ) : (
                <>
                  {fieldList.map((field: string) => (
                    <div key={field}>
                      <label className="mb-1.5 block text-xs font-medium text-gray-700">
                        {fieldLabels[field] || field}
                      </label>
                      <input
                        type={field === "email" ? "email" : "text"}
                        name={field}
                        value={formData[field] || ""}
                        onChange={(e) => handleChange(field, e.target.value)}
                        placeholder={fieldLabels[field] || field}
                        required={field === "email"}
                        disabled={status === "submitting"}
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
                      />
                    </div>
                  ))}
                  {status === "error" && <p className="text-xs text-red-600">{message}</p>}
                  <button
                    type="submit"
                    disabled={status === "submitting"}
                    className="w-full rounded-full bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {status === "submitting" ? "Sending..." : submitText}
                  </button>
                </>
              )}
            </form>
          </div>
        ) : isInline ? (
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{headline}</h2>
            {subheadline && <p className="mt-2 text-sm text-gray-600">{subheadline}</p>}
            {status === "success" ? (
              <div className="mt-4 rounded-lg bg-emerald-50 p-4 text-center text-sm text-emerald-700">{message}</div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4">
                <div className="flex gap-3">
                  <input
                    type="email"
                    name="email"
                    value={formData.email || ""}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="Enter your email"
                    required
                    disabled={status === "submitting"}
                    className="flex-1 rounded-full border border-gray-300 px-5 py-2.5 text-sm outline-none focus:border-indigo-500 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={status === "submitting"}
                    className="rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {status === "submitting" ? "..." : submitText}
                  </button>
                </div>
                {status === "error" && <p className="mt-2 text-xs text-red-600">{message}</p>}
              </form>
            )}
          </div>
        ) : (
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900">{headline}</h2>
            {subheadline && <p className="mt-2 text-sm text-gray-600">{subheadline}</p>}
            {status === "success" ? (
              <div className="mt-6 rounded-lg bg-emerald-50 p-4 text-center text-sm text-emerald-700">{message}</div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-3">
                {fieldList.map((field: string) => (
                  <input
                    key={field}
                    type={field === "email" ? "email" : "text"}
                    name={field}
                    value={formData[field] || ""}
                    onChange={(e) => handleChange(field, e.target.value)}
                    placeholder={fieldLabels[field] || field}
                    required={field === "email"}
                    disabled={status === "submitting"}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 disabled:opacity-50"
                  />
                ))}
                {status === "error" && <p className="text-xs text-red-600">{message}</p>}
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="w-full rounded-full bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {status === "submitting" ? "Sending..." : submitText}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
      {children}
    </section>
  )
}
