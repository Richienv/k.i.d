"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Users,
  Activity,
  Globe,
  MessageSquare,
  Calendar,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  MoreHorizontal,
  Loader2,
  Shield,
  Zap,
  BarChart3,
} from "lucide-react"

interface ClientWithStats {
  id: string
  brandName: string
  businessEmail: string | null
  subdomain: string | null
  whatsappNumber: string | null
  openclawWorkspaceId: string | null
  botTone: string
  offerDescription: string | null
  bookingLink: string | null
  createdAt: Date
  updatedAt: Date
  leadsCount: number
  meetingsCount: number
  landingPageUrl: string | null
  subscription?: {
    id: string
    status: string
    plan_name: string
    amount_usd: number
    start_date: string
    end_date: string
    next_billing_date: string
    auto_renew: boolean
  } | null
  botHealth?: {
    id: string
    status: string
    uptime_seconds: number
    messages_processed: number
    leads_generated: number
    error_count: number
    last_health_check_at: string
  } | null
  integrations: {
    id: string
    provider: string
    status: string
  }[]
  deploymentJobs: {
    id: string
    status: string
    dashboardUrl: string | null
    landingPageUrl: string | null
    createdAt: Date
  }[]
}

interface AdminClientsClientProps {
  initialClients: ClientWithStats[]
}

export function AdminClientsClient({ initialClients }: AdminClientsClientProps) {
  const router = useRouter()
  const [clients, setClients] = useState(initialClients)
  const [selectedClient, setSelectedClient] = useState<ClientWithStats | null>(null)
  const [checkingHealth, setCheckingHealth] = useState<string | null>(null)
  const [filter, setFilter] = useState("all")

  const filteredClients = clients.filter((client) => {
    if (filter === "active") return client.openclawWorkspaceId
    if (filter === "inactive") return !client.openclawWorkspaceId
    if (filter === "has_leads") return client.leadsCount > 0
    return true
  })

  async function checkBotHealth(clientId: string) {
    setCheckingHealth(clientId)
    // Simulate health check API call
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setCheckingHealth(null)
    // Refresh would happen here
  }

  function getStatusColor(status: string) {
    switch (status) {
      case "completed":
      case "connected":
      case "active":
        return "text-emerald-600 bg-emerald-50 border-emerald-200"
      case "provisioning":
      case "pending":
        return "text-amber-600 bg-amber-50 border-amber-200"
      case "failed":
      case "error":
      case "disconnected":
        return "text-red-600 bg-red-50 border-red-200"
      default:
        return "text-gray-600 bg-gray-50 border-gray-200"
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1">
            <Shield className="h-3.5 w-3.5 text-foreground" strokeWidth={1.5} />
            <span className="text-[10px] font-medium uppercase tracking-wider">Admin</span>
          </div>
          <h1 className="font-serif text-4xl font-bold tracking-tight">Client Management.</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage all clients, monitor bot health, and track subscriptions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-md border border-border/60 bg-background px-3 py-2 text-sm"
          >
            <option value="all">All Clients</option>
            <option value="active">Active Bots</option>
            <option value="inactive">Inactive</option>
            <option value="has_leads">Has Leads</option>
          </select>
          <button
            onClick={() => router.push("/onboarding")}
            className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background"
          >
            <Zap className="h-3.5 w-3.5" />
            New Client
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border/60 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-emerald-50 p-2">
              <Users className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Clients</p>
              <p className="text-2xl font-semibold">{clients.length}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border/60 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-blue-50 p-2">
              <Activity className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active Bots</p>
              <p className="text-2xl font-semibold">
                {clients.filter((c) => c.openclawWorkspaceId).length}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border/60 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-purple-50 p-2">
              <MessageSquare className="h-4 w-4 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Leads</p>
              <p className="text-2xl font-semibold">
                {clients.reduce((acc, c) => acc + c.leadsCount, 0)}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border/60 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-amber-50 p-2">
              <Calendar className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Upcoming Meetings</p>
              <p className="text-2xl font-semibold">
                {clients.reduce((acc, c) => acc + c.meetingsCount, 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Clients Table */}
      <div className="rounded-xl border border-border/60 bg-card">
        <div className="border-b border-border/60 px-6 py-4">
          <h2 className="font-semibold">All Clients</h2>
        </div>
        <div className="divide-y divide-border/60">
          {filteredClients.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Users className="mx-auto h-10 w-10 text-muted-foreground/30" strokeWidth={1.5} />
              <p className="mt-4 text-sm text-muted-foreground">No clients found</p>
            </div>
          ) : (
            filteredClients.map((client) => (
              <div
                key={client.id}
                className="flex items-center justify-between px-6 py-4 hover:bg-secondary/30"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground/5 font-medium text-foreground">
                    {client.brandName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-medium">{client.brandName}</h3>
                    <p className="text-xs text-muted-foreground">
                      {client.businessEmail || "No email"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  {/* Bot Health Status */}
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Bot Status
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${
                        client.botHealth?.status === "running"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                          : client.openclawWorkspaceId
                          ? "border-amber-200 bg-amber-50 text-amber-600"
                          : "border-gray-200 bg-gray-50 text-gray-600"
                      }`}
                    >
                      {client.botHealth?.status === "running" ? (
                        <>
                          <CheckCircle className="h-3 w-3" />
                          Running
                        </>
                      ) : client.openclawWorkspaceId ? (
                        <>
                          <Clock className="h-3 w-3" />
                          Idle
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" />
                          Not Deployed
                        </>
                      )}
                    </span>
                  </div>

                  {/* Subscription Status */}
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Subscription
                    </p>
                    {client.subscription ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${
                          client.subscription.status === "active"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                            : client.subscription.status === "paused"
                            ? "border-amber-200 bg-amber-50 text-amber-600"
                            : "border-red-200 bg-red-50 text-red-600"
                        }`}
                      >
                        {client.subscription.status === "active" && <CheckCircle className="h-3 w-3" />}
                        {client.subscription.plan_name}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">No plan</span>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Leads
                    </p>
                    <p className="font-medium">{client.leadsCount}</p>
                  </div>

                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Meetings
                    </p>
                    <p className="font-medium">{client.meetingsCount}</p>
                  </div>

                  {/* Channels */}
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Channels
                    </p>
                    <div className="flex gap-1">
                      {client.integrations.map((integration) => (
                        <span
                          key={integration.id}
                          className={`h-2 w-2 rounded-full ${
                            integration.status === "connected"
                              ? "bg-emerald-500"
                              : integration.status === "pending"
                              ? "bg-amber-500"
                              : "bg-red-500"
                          }`}
                          title={`${integration.provider}: ${integration.status}`}
                        />
                      ))}
                      {client.integrations.length === 0 && (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {client.landingPageUrl && (
                      <a
                        href={client.landingPageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-border/60 p-2 hover:bg-secondary"
                        title="View Landing Page"
                      >
                        <Globe className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {client.openclawWorkspaceId && (
                      <button
                        onClick={() => checkBotHealth(client.id)}
                        disabled={checkingHealth === client.id}
                        className="rounded-full border border-border/60 p-2 hover:bg-secondary disabled:opacity-50"
                        title="Check Bot Health"
                      >
                        {checkingHealth === client.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Activity className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <a
                      href={`/dashboard?client=${client.id}`}
                      className="rounded-full border border-border/60 p-2 hover:bg-secondary"
                      title="View Dashboard"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                    </a>
                    <button
                      onClick={() => setSelectedClient(client)}
                      className="rounded-full border border-border/60 p-2 hover:bg-secondary"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Client Detail Modal */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-card p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">{selectedClient.brandName}</h2>
              <button
                onClick={() => setSelectedClient(null)}
                className="rounded-full p-2 hover:bg-secondary"
              >
                <AlertCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Basic Info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedClient.businessEmail || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">WhatsApp</p>
                  <p className="font-medium">{selectedClient.whatsappNumber || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Subdomain</p>
                  <p className="font-medium">{selectedClient.subdomain || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Workspace ID</p>
                  <p className="font-medium">{selectedClient.openclawWorkspaceId || "Not deployed"}</p>
                </div>
              </div>

              {/* Deployment Status */}
              {selectedClient.deploymentJobs.length > 0 && (
                <div className="rounded-lg border border-border/60 p-4">
                  <h3 className="mb-3 font-medium">Latest Deployment</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Status</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs ${getStatusColor(
                          selectedClient.deploymentJobs[0].status
                        )}`}
                      >
                        {selectedClient.deploymentJobs[0].status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Created</span>
                      <span className="text-sm">
                        {new Date(selectedClient.deploymentJobs[0].createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Subscription Info */}
              {selectedClient.subscription && (
                <div className="rounded-lg border border-border/60 p-4">
                  <h3 className="mb-3 font-medium">Subscription Details</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Plan</span>
                      <span className="font-medium">{selectedClient.subscription.plan_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Status</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs ${getStatusColor(
                          selectedClient.subscription.status
                        )}`}
                      >
                        {selectedClient.subscription.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Amount</span>
                      <span className="font-medium">${selectedClient.subscription.amount_usd}/year</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Next Billing</span>
                      <span className="text-sm">
                        {new Date(selectedClient.subscription.next_billing_date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Bot Health */}
              {selectedClient.botHealth && (
                <div className="rounded-lg border border-border/60 p-4">
                  <h3 className="mb-3 font-medium">Bot Health Metrics</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Status</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs ${getStatusColor(
                          selectedClient.botHealth.status
                        )}`}
                      >
                        {selectedClient.botHealth.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Messages Processed</span>
                      <span className="font-medium">{selectedClient.botHealth.messages_processed}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Leads Generated</span>
                      <span className="font-medium">{selectedClient.botHealth.leads_generated}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Uptime</span>
                      <span className="text-sm">
                        {Math.floor(selectedClient.botHealth.uptime_seconds / 3600)}h
                      </span>
                    </div>
                    {selectedClient.botHealth.error_count > 0 && (
                      <div className="flex items-center justify-between text-red-600">
                        <span className="text-sm">Errors</span>
                        <span className="font-medium">{selectedClient.botHealth.error_count}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Integrations */}
              <div className="rounded-lg border border-border/60 p-4">
                <h3 className="mb-3 font-medium">Connected Channels</h3>
                {selectedClient.integrations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No channels connected</p>
                ) : (
                  <div className="space-y-2">
                    {selectedClient.integrations.map((integration) => (
                      <div
                        key={integration.id}
                        className="flex items-center justify-between rounded-md bg-secondary/30 px-3 py-2"
                      >
                        <span className="text-sm capitalize">{integration.provider}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-xs ${getStatusColor(
                            integration.status
                          )}`}
                        >
                          {integration.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <a
                  href={`/dashboard?client=${selectedClient.id}`}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground py-3 text-sm font-medium text-background"
                >
                  <BarChart3 className="h-4 w-4" />
                  View Dashboard
                </a>
                {selectedClient.landingPageUrl && (
                  <a
                    href={selectedClient.landingPageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border/60 py-3 text-sm font-medium"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Landing Page
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
