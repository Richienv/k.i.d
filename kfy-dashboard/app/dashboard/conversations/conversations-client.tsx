"use client"

import { useState } from "react"
import Link from "next/link"
import {
  MessageSquare,
  Search,
  Filter,
  ArrowUpRight,
  Bot,
  User,
  Phone,
  Mail,
  Clock,
} from "lucide-react"

interface Conversation {
  id: string
  channel: string
  updatedAt: string
  lead: {
    id: string
    name: string
    status: string
    whatsapp: string | null
    email: string | null
    score: number
  }
  lastMessage: {
    content: string
    senderType: string
    createdAt: string
  } | null
  messageCount: number
}

const statusColors: Record<string, string> = {
  NEW: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  CONTACTED: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  ENGAGED: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20",
  QUALIFYING: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  QUALIFIED: "bg-green-500/10 text-green-500 border-green-500/20",
  MEETING_BOOKED: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  WON: "bg-green-600/10 text-green-600 border-green-600/20",
  LOST: "bg-red-500/10 text-red-500 border-red-500/20",
}

export function ConversationsClient({
  initialConversations,
}: {
  initialConversations: Conversation[]
}) {
  const [conversations] = useState(initialConversations)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null)

  const filteredConversations = conversations.filter((c) => {
    const matchesSearch =
      c.lead.name.toLowerCase().includes(search.toLowerCase()) ||
      c.lastMessage?.content.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = !statusFilter || c.lead.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const uniqueStatuses = [...new Set(conversations.map((c) => c.lead.status))]

  function formatTime(dateStr: string) {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return "Just now"
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-4xl font-bold tracking-tight">
          Conversations.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View and manage all bot conversations with your leads.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border/60 bg-card py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-foreground/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter(null)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                !statusFilter
                  ? "bg-foreground text-background"
                  : "border border-border/60 hover:bg-secondary"
              }`}
            >
              All
            </button>
            {uniqueStatuses.map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === status
                    ? "bg-foreground text-background"
                    : "border border-border/60 hover:bg-secondary"
                }`}
              >
                {status.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Conversations List */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* List */}
        <div className="lg:col-span-2">
          <div className="rounded-lg border border-border/60 bg-card">
            {filteredConversations.length === 0 ? (
              <div className="flex min-h-[300px] items-center justify-center text-sm text-muted-foreground">
                No conversations found
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {filteredConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv)}
                    className={`w-full p-4 text-left transition-colors hover:bg-secondary/50 ${
                      selectedConversation?.id === conv.id ? "bg-secondary/50" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary font-serif font-bold">
                        {conv.lead.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-medium">{conv.lead.name}</p>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {formatTime(conv.updatedAt)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {conv.lastMessage?.content || "No messages yet"}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              statusColors[conv.lead.status] ||
                              "bg-gray-500/10 text-gray-500"
                            }`}
                          >
                            {conv.lead.status.replace("_", " ")}
                          </span>
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <MessageSquare className="h-3 w-3" />
                            {conv.messageCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Preview */}
        <div className="lg:col-span-3">
          {selectedConversation ? (
            <div className="rounded-lg border border-border/60 bg-card">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border/60 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary font-serif text-lg font-bold">
                    {selectedConversation.lead.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-medium">
                      {selectedConversation.lead.name}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {selectedConversation.lead.whatsapp && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {selectedConversation.lead.whatsapp}
                        </span>
                      )}
                      {selectedConversation.lead.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {selectedConversation.lead.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <Link
                  href={`/dashboard/leads/${selectedConversation.lead.id}`}
                  className="flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
                >
                  View Lead
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 border-b border-border/60 p-4">
                <div className="text-center">
                  <p className="text-2xl font-bold">
                    {selectedConversation.messageCount}
                  </p>
                  <p className="text-xs text-muted-foreground">Messages</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">
                    {selectedConversation.lead.score}%
                  </p>
                  <p className="text-xs text-muted-foreground">Lead Score</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold capitalize">
                    {selectedConversation.channel}
                  </p>
                  <p className="text-xs text-muted-foreground">Channel</p>
                </div>
              </div>

              {/* Last Message Preview */}
              <div className="p-4">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Last Message
                </p>
                {selectedConversation.lastMessage ? (
                  <div
                    className={`flex gap-3 ${
                      selectedConversation.lastMessage.senderType === "bot"
                        ? ""
                        : "flex-row-reverse"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        selectedConversation.lastMessage.senderType === "bot"
                          ? "bg-cyan-500/20"
                          : "bg-secondary"
                      }`}
                    >
                      {selectedConversation.lastMessage.senderType === "bot" ? (
                        <Bot className="h-4 w-4 text-cyan-500" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                        selectedConversation.lastMessage.senderType === "bot"
                          ? "rounded-tl-sm bg-secondary"
                          : "rounded-tr-sm bg-cyan-500/20"
                      }`}
                    >
                      <p className="text-sm">
                        {selectedConversation.lastMessage.content}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {formatTime(selectedConversation.lastMessage.createdAt)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No messages in this conversation yet.
                  </p>
                )}

                <Link
                  href={`/dashboard/conversations/${selectedConversation.id}`}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                >
                  View Full Timeline
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[400px] items-center justify-center rounded-lg border border-dashed border-border/60 bg-card/50">
              <div className="text-center">
                <MessageSquare className="mx-auto h-10 w-10 text-muted-foreground/30" />
                <p className="mt-3 text-sm text-muted-foreground">
                  Select a conversation to view details
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
