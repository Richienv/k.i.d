"use client"

import { useRouter } from "next/navigation"
import { Search, X } from "lucide-react"
import { useState } from "react"

const statuses = [
  "ALL",
  "NEW",
  "CONTACTED",
  "ENGAGED",
  "QUALIFYING",
  "QUALIFIED",
  "BOOKING_SENT",
  "MEETING_BOOKED",
  "WON",
  "LOST",
  "ESCALATED",
]

export function LeadsFilter({
  currentStatus,
  currentSearch,
}: {
  currentStatus?: string
  currentSearch?: string
}) {
  const router = useRouter()
  const [search, setSearch] = useState(currentSearch || "")

  function applyFilters(status?: string, searchVal?: string) {
    const params = new URLSearchParams()
    const s = status ?? currentStatus
    const q = searchVal ?? search

    if (s && s !== "ALL") params.set("status", s)
    if (q) params.set("search", q)

    router.push(`/dashboard/leads?${params.toString()}`)
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-1">
        {statuses.map((status) => {
          const active = (currentStatus || "ALL") === status
          return (
            <button
              key={status}
              onClick={() => applyFilters(status, search)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "border border-border/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {status === "ALL" ? "All" : status.replace("_", " ")}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <input
            placeholder="Search leads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyFilters(undefined, search)
            }}
            className="h-8 w-48 rounded-md border border-border/60 bg-card pl-8 text-xs text-foreground placeholder-muted-foreground outline-none focus:border-foreground/30"
          />
        </div>
        {(currentSearch || currentStatus) && (
          <button
            onClick={() => {
              setSearch("")
              router.push("/dashboard/leads")
            }}
            className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
