"use client"

import { useState, useMemo } from "react"
import {
  Bot,
  User,
  MessageSquare,
  Activity,
  ChevronDown,
  ChevronUp,
  Filter,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Message {
  id: string
  content: string
  senderType: string
  channel: string
  createdAt: string
}

interface BotAction {
  id: string
  actionType: string
  description: string
  createdAt: string
}

interface TimelineItem {
  id: string
  type: "message" | "action"
  timestamp: string
  data: Message | BotAction
}

const actionTypeLabels: Record<string, string> = {
  lead_auto_created: "Lead Created",
  status_changed: "Status Changed",
  meeting_booked: "Meeting Booked",
  qualification_scored: "Qualification Scored",
  message_sent: "Message Sent",
}

const actionTypeColors: Record<string, string> = {
  lead_auto_created: "bg-blue-500/20 text-blue-500 border-blue-500/30",
  status_changed: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30",
  meeting_booked: "bg-green-500/20 text-green-500 border-green-500/30",
  qualification_scored: "bg-purple-500/20 text-purple-500 border-purple-500/30",
  message_sent: "bg-cyan-500/20 text-cyan-500 border-cyan-500/30",
}

export function ConversationTimeline({
  messages,
  botActions,
  leadName,
}: {
  messages: Message[]
  botActions: BotAction[]
  leadName: string
}) {
  const [showActions, setShowActions] = useState(true)
  const [expanded, setExpanded] = useState(true)

  const timeline = useMemo(() => {
    const items: TimelineItem[] = []

    messages.forEach((msg) => {
      items.push({
        id: msg.id,
        type: "message",
        timestamp: msg.createdAt,
        data: msg,
      })
    })

    if (showActions) {
      botActions.forEach((action) => {
        items.push({
          id: action.id,
          type: "action",
          timestamp: action.createdAt,
          data: action,
        })
      })
    }

    return items.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )
  }, [messages, botActions, showActions])

  function formatTime(dateStr: string) {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    })
  }

  // Group items by date
  const groupedTimeline = useMemo(() => {
    const groups: Record<string, TimelineItem[]> = {}

    timeline.forEach((item) => {
      const date = new Date(item.timestamp).toDateString()
      if (!groups[date]) {
        groups[date] = []
      }
      groups[date].push(item)
    })

    return Object.entries(groups).map(([date, items]) => ({
      date,
      items,
    }))
  }, [timeline])

  return (
    <div className="rounded-lg border border-border/60 bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-serif text-lg font-semibold">Timeline</h3>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
            {timeline.length} events
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowActions(!showActions)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              showActions
                ? "bg-foreground text-background"
                : "border border-border/60 hover:bg-secondary"
            )}
          >
            <Activity className="h-3 w-3" />
            Bot Actions
          </button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 rounded-full border border-border/60 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3 w-3" />
                Collapse
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" />
                Expand
              </>
            )}
          </button>
        </div>
      </div>

      {/* Timeline Content */}
      <div
        className={cn(
          "overflow-y-auto transition-all",
          expanded ? "max-h-[600px]" : "max-h-[200px]"
        )}
      >
        {groupedTimeline.length === 0 ? (
          <div className="flex min-h-[200px] items-center justify-center text-sm text-muted-foreground">
            No messages yet
          </div>
        ) : (
          <div className="p-5">
            {groupedTimeline.map((group, groupIndex) => (
              <div key={group.date} className="relative">
                {/* Date Header */}
                <div className="sticky top-0 z-10 mb-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-border/60" />
                  <span className="rounded-full bg-secondary px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {formatDate(group.items[0].timestamp)}
                  </span>
                  <div className="h-px flex-1 bg-border/60" />
                </div>

                {/* Items */}
                <div className="space-y-3">
                  {group.items.map((item) => {
                    if (item.type === "message") {
                      const msg = item.data as Message
                      const isBot = msg.senderType === "bot"
                      const isLead = msg.senderType === "lead"

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex gap-3",
                            isLead ? "justify-start" : "justify-end"
                          )}
                        >
                          {isLead && (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary font-serif text-sm font-bold">
                              {leadName.charAt(0)}
                            </div>
                          )}
                          <div
                            className={cn(
                              "max-w-[75%] rounded-2xl px-4 py-2.5",
                              isLead
                                ? "rounded-bl-sm bg-secondary"
                                : isBot
                                ? "rounded-br-sm bg-cyan-500/10"
                                : "rounded-br-sm bg-amber-500/10"
                            )}
                          >
                            <div className="mb-1 flex items-center gap-1.5">
                              {isBot && (
                                <Bot className="h-2.5 w-2.5 text-cyan-500" />
                              )}
                              <span className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                                {isBot
                                  ? "ClawdBot"
                                  : msg.senderType === "human"
                                  ? "You"
                                  : leadName}
                              </span>
                            </div>
                            <p className="text-[13px] leading-relaxed">
                              {msg.content}
                            </p>
                            <p className="mt-1 text-[9px] tabular-nums text-muted-foreground/60">
                              {formatTime(msg.createdAt)}
                            </p>
                          </div>
                          {!isLead && (
                            <div
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                                isBot ? "bg-cyan-500/20" : "bg-amber-500/20"
                              )}
                            >
                              {isBot ? (
                                <Bot className="h-4 w-4 text-cyan-500" />
                              ) : (
                                <User className="h-4 w-4 text-amber-500" />
                              )}
                            </div>
                          )}
                        </div>
                      )
                    } else {
                      const action = item.data as BotAction
                      const colorClass =
                        actionTypeColors[action.actionType] ||
                        "bg-gray-500/20 text-gray-500 border-gray-500/30"

                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-center"
                        >
                          <div
                            className={cn(
                              "flex items-center gap-2 rounded-full border px-3 py-1.5",
                              colorClass
                            )}
                          >
                            <Activity className="h-3 w-3" />
                            <span className="text-[10px] font-medium">
                              {action.description}
                            </span>
                            <span className="text-[9px] opacity-60">
                              {formatTime(action.createdAt)}
                            </span>
                          </div>
                        </div>
                      )
                    }
                  })}
                </div>

                {groupIndex < groupedTimeline.length - 1 && (
                  <div className="my-6" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
