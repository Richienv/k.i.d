import { cn } from "@/lib/utils"

const statusConfig: Record<string, { label: string; dot: string }> = {
  NEW: { label: "New", dot: "bg-blue-500" },
  CONTACTED: { label: "Contacted", dot: "bg-cyan-500" },
  ENGAGED: { label: "Engaged", dot: "bg-teal-500" },
  QUALIFYING: { label: "Qualifying", dot: "bg-amber-500" },
  QUALIFIED: { label: "Qualified", dot: "bg-emerald-500" },
  BOOKING_SENT: { label: "Booking Sent", dot: "bg-purple-500" },
  MEETING_BOOKED: { label: "Meeting Booked", dot: "bg-indigo-500" },
  WON: { label: "Won", dot: "bg-green-500" },
  LOST: { label: "Lost", dot: "bg-red-500" },
  ESCALATED: { label: "Escalated", dot: "bg-orange-500" },
}

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, dot: "bg-gray-400" }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {config.label}
    </span>
  )
}
