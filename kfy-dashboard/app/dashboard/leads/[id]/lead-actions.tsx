"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Send, UserX, Trophy, AlertTriangle } from "lucide-react"

export function LeadActions({
  leadId,
  currentStatus,
}: {
  leadId: string
  currentStatus: string
}) {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [channel, setChannel] = useState("whatsapp")
  const [sending, setSending] = useState(false)
  const [updating, setUpdating] = useState(false)

  async function sendMessage() {
    if (!message.trim()) return
    setSending(true)
    try {
      await fetch(`/api/leads/${leadId}/send-message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message, channel }),
      })
      setMessage("")
      router.refresh()
    } catch (error) {
      console.error("Failed to send message:", error)
    } finally {
      setSending(false)
    }
  }

  async function updateStatus(newStatus: string) {
    setUpdating(true)
    try {
      await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      router.refresh()
    } catch (error) {
      console.error("Failed to update status:", error)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Send Message */}
      <div className="rounded-lg border border-border/60 bg-card p-5">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Send Message</h3>
        <div className="mt-3 space-y-3">
          <div className="flex gap-2">
            {["whatsapp", "email"].map((ch) => (
              <button
                key={ch}
                onClick={() => setChannel(ch)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize transition-colors ${
                  channel === ch
                    ? "bg-foreground text-background"
                    : "border border-border/60 text-muted-foreground hover:bg-secondary"
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
          <textarea
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-md border border-border/60 bg-background px-3 py-2 text-sm placeholder-muted-foreground outline-none focus:border-foreground/30"
          />
          <button
            onClick={sendMessage}
            disabled={sending || !message.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-foreground/90 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? "Sending..." : "Send as Human"}
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-lg border border-border/60 bg-card p-5">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Quick Actions</h3>
        <div className="mt-3 space-y-1.5">
          {currentStatus !== "WON" && (
            <button
              onClick={() => updateStatus("WON")}
              disabled={updating}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-40"
            >
              <Trophy className="h-3.5 w-3.5" />
              Mark as Won
            </button>
          )}
          {currentStatus !== "LOST" && (
            <button
              onClick={() => updateStatus("LOST")}
              disabled={updating}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-40"
            >
              <UserX className="h-3.5 w-3.5" />
              Mark as Lost
            </button>
          )}
          {currentStatus !== "ESCALATED" && (
            <button
              onClick={() => updateStatus("ESCALATED")}
              disabled={updating}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-orange-600 transition-colors hover:bg-orange-50 disabled:opacity-40"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Escalate to Human
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
