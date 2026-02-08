"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  User,
  MessageSquare,
  Calendar,
  ArrowUpRight,
  RefreshCw,
  GripVertical,
  Phone,
  Mail,
  Star,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Meeting {
  id: string
  scheduledAt: string
  status: string
}

interface Lead {
  id: string
  name: string
  email: string | null
  whatsapp: string | null
  status: string
  score: number
  source: string
  lastActivityAt: string
  meetings: Meeting[]
  _count: { conversations: number }
}

interface Column {
  id: string
  label: string
  color: string
}

interface PipelineClientProps {
  columns: Column[]
  initialLeads: Record<string, Lead[]>
}

export function PipelineClient({ columns, initialLeads }: PipelineClientProps) {
  const router = useRouter()
  const [leads, setLeads] = useState(initialLeads)
  const [draggedLead, setDraggedLead] = useState<Lead | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null)

  const refreshData = useCallback(() => {
    router.refresh()
  }, [router])

  const handleDragStart = (lead: Lead) => {
    setDraggedLead(lead)
  }

  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault()
    setDragOverColumn(columnId)
  }

  const handleDragLeave = () => {
    setDragOverColumn(null)
  }

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault()
    setDragOverColumn(null)

    if (!draggedLead || draggedLead.status === newStatus) {
      setDraggedLead(null)
      return
    }

    const oldStatus = draggedLead.status

    // Optimistic update
    setLeads((prev) => {
      const updated = { ...prev }
      updated[oldStatus] = updated[oldStatus].filter((l) => l.id !== draggedLead.id)
      updated[newStatus] = [{ ...draggedLead, status: newStatus }, ...updated[newStatus]]
      return updated
    })

    setDraggedLead(null)

    // Persist to server
    try {
      const res = await fetch(`/api/leads/${draggedLead.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!res.ok) {
        // Revert on failure
        setLeads((prev) => {
          const reverted = { ...prev }
          reverted[newStatus] = reverted[newStatus].filter((l) => l.id !== draggedLead.id)
          reverted[oldStatus] = [{ ...draggedLead, status: oldStatus }, ...reverted[oldStatus]]
          return reverted
        })
      } else {
        router.refresh()
      }
    } catch {
      // Revert on error
      setLeads((prev) => {
        const reverted = { ...prev }
        reverted[newStatus] = reverted[newStatus].filter((l) => l.id !== draggedLead.id)
        reverted[oldStatus] = [{ ...draggedLead, status: oldStatus }, ...reverted[oldStatus]]
        return reverted
      })
    }
  }

  const totalLeads = Object.values(leads).flat().length

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-4xl font-bold tracking-tight">Pipeline.</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag and drop leads to update their status. {totalLeads} total leads.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/leads"
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            List View
          </Link>
          <button
            onClick={refreshData}
            className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>
      </div>

      {/* Pipeline Columns */}
      <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
        {columns.map((column) => (
          <div
            key={column.id}
            className={cn(
              "flex w-72 flex-shrink-0 flex-col rounded-lg border border-border/60 bg-card transition-colors",
              dragOverColumn === column.id && "border-foreground/30 bg-secondary/50"
            )}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}
          >
            {/* Column Header */}
            <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
              <span className={cn("h-2 w-2 rounded-full", column.color)} />
              <span className="text-sm font-medium">{column.label}</span>
              <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                {leads[column.id]?.length || 0}
              </span>
            </div>

            {/* Column Content */}
            <div className="flex-1 space-y-2 overflow-y-auto p-2">
              {leads[column.id]?.length === 0 ? (
                <div className="flex h-24 items-center justify-center rounded-md border border-dashed border-border/60 text-xs text-muted-foreground">
                  No leads
                </div>
              ) : (
                leads[column.id]?.map((lead) => (
                  <div
                    key={lead.id}
                    draggable
                    onDragStart={() => handleDragStart(lead)}
                    className={cn(
                      "group cursor-grab rounded-lg border border-border/60 bg-background p-3 transition-all hover:border-border hover:shadow-sm active:cursor-grabbing",
                      draggedLead?.id === lead.id && "opacity-50"
                    )}
                  >
                    {/* Lead Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary font-serif text-xs font-bold">
                          {lead.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{lead.name}</p>
                          <p className="text-[10px] capitalize text-muted-foreground">
                            {lead.source.replace("_", " ")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/50" />
                      </div>
                    </div>

                    {/* Lead Details */}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {lead.score > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600">
                          <Star className="h-2.5 w-2.5" />
                          {lead.score}
                        </span>
                      )}
                      {lead._count.conversations > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                          <MessageSquare className="h-2.5 w-2.5" />
                          {lead._count.conversations}
                        </span>
                      )}
                      {lead.meetings.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-600">
                          <Calendar className="h-2.5 w-2.5" />
                          Booked
                        </span>
                      )}
                    </div>

                    {/* Contact Info */}
                    <div className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground">
                      {lead.whatsapp && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-2.5 w-2.5" />
                          {lead.whatsapp}
                        </span>
                      )}
                      {lead.email && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Mail className="h-2.5 w-2.5" />
                          {lead.email}
                        </span>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="mt-2 flex items-center justify-between border-t border-border/40 pt-2">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(lead.lastActivityAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <Link
                        href={`/dashboard/leads/${lead.id}`}
                        className="flex items-center gap-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
                      >
                        View
                        <ArrowUpRight className="h-2.5 w-2.5" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
