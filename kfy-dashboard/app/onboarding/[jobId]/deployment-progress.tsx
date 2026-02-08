"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  Loader2,
  Check,
  X,
  Sparkles,
  ExternalLink,
  ArrowRight,
} from "lucide-react"

interface DeploymentStatus {
  jobId: string
  status: string
  currentStep: string
  currentStepStatus: string
  completedSteps: string[]
  allSteps: string[]
  errorMessage?: string
  dashboardUrl?: string
  landingPageUrl?: string
  client: {
    brandName: string
    subdomain: string
  }
}

const STEP_LABELS: Record<string, string> = {
  create_openclaw_workspace: "Creating OpenClaw workspace",
  configure_bot_personality: "Configuring bot personality",
  setup_whatsapp_business: "Setting up WhatsApp Business",
  connect_gmail: "Connecting Gmail",
  generate_landing_page: "Generating landing page",
  deploy_landing_page: "Deploying landing page",
  connect_webhooks: "Connecting webhooks",
  verify_all_systems: "Verifying all systems",
}

export function DeploymentProgress({ params }: { params: Promise<{ jobId: string }> }) {
  const unwrappedParams = use(params)
  const router = useRouter()
  const [status, setStatus] = useState<DeploymentStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let interval: NodeJS.Timeout

    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/deploy/one-click?jobId=${unwrappedParams.jobId}`)
        if (!res.ok) throw new Error("Failed to fetch status")
        const json = await res.json()
        setStatus(json.data)

        // Stop polling if completed or failed
        if (json.data.status === "completed" || json.data.status === "failed") {
          clearInterval(interval)
        }
      } catch (err: any) {
        setError(err.message)
        clearInterval(interval)
      }
    }

    fetchStatus()
    interval = setInterval(fetchStatus, 2000) // Poll every 2 seconds

    return () => clearInterval(interval)
  }, [unwrappedParams.jobId])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <X className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="font-serif text-2xl font-semibold">Error</h2>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <Link
            href="/onboarding"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-background"
          >
            Try Again
          </Link>
        </div>
      </div>
    )
  }

  if (!status) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const progress =
    status.allSteps.length > 0
      ? (status.completedSteps.length / status.allSteps.length) * 100
      : 0

  const isCompleted = status.status === "completed"
  const isFailed = status.status === "failed"

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-foreground" strokeWidth={1.5} />
            <span className="text-xs font-medium">
              {isCompleted
                ? "Deployment Complete"
                : isFailed
                ? "Deployment Failed"
                : "Deploying Your System"}
            </span>
          </div>
          <h1 className="font-serif text-4xl font-bold tracking-tight">
            {status.client.brandName}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isCompleted
              ? "Your lead generation machine is live!"
              : isFailed
              ? "Something went wrong during deployment"
              : "Setting up OpenClaw + Landing Page + Dashboard..."}
          </p>
        </div>

        {/* Main Card */}
        <div className="rounded-xl border border-border/60 bg-card p-8">
          {!isCompleted && !isFailed && (
            <>
              {/* Progress Bar */}
              <div className="mb-8">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {Math.round(progress)}% Complete
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ~{Math.max(0, 90 - Math.round((progress / 100) * 90))} seconds
                    remaining
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-2 rounded-full bg-foreground transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Steps */}
              <div className="space-y-3">
                {status.allSteps.map((step, idx) => {
                  const isCompleted = status.completedSteps.includes(step)
                  const isCurrent = status.currentStep === step
                  const isRunning = isCurrent && status.currentStepStatus === "running"

                  return (
                    <div
                      key={step}
                      className={`flex items-center gap-3 rounded-md border px-4 py-3 transition-colors ${
                        isCurrent
                          ? "border-foreground/40 bg-foreground/5"
                          : "border-border/40"
                      }`}
                    >
                      <div
                        className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full ${
                          isCompleted
                            ? "bg-emerald-500 text-white"
                            : isCurrent
                            ? "bg-foreground text-background"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : isRunning ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <span className="text-xs font-medium">{idx + 1}</span>
                        )}
                      </div>
                      <span
                        className={`text-sm ${
                          isCurrent ? "font-medium" : ""
                        }`}
                      >
                        {STEP_LABELS[step] || step}
                      </span>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {/* Success State */}
          {isCompleted && (
            <div className="space-y-6">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
                <Check className="h-10 w-10 text-emerald-600" />
              </div>

              <div className="text-center">
                <h2 className="font-serif text-2xl font-semibold">
                  🎉 You're live!
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your complete lead generation system is now running
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-border/40 bg-secondary/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Dashboard</span>
                  <a
                    href={status.dashboardUrl || "/dashboard"}
                    className="flex items-center gap-1 text-xs text-foreground hover:underline"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Landing Page</span>
                  <a
                    href={status.landingPageUrl || `/lp/${status.client.subdomain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-foreground hover:underline"
                  >
                    View
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="flex gap-3">
                <Link
                  href={status.dashboardUrl || "/dashboard"}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 font-medium text-background"
                >
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={status.landingPageUrl || `/lp/${status.client.subdomain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border/60 px-6 py-3 font-medium transition-colors hover:bg-secondary"
                >
                  View Landing Page
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          )}

          {/* Failed State */}
          {isFailed && (
            <div className="space-y-6">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
                <X className="h-10 w-10 text-red-600" />
              </div>

              <div className="text-center">
                <h2 className="font-serif text-2xl font-semibold">
                  Deployment Failed
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {status.errorMessage || "An error occurred during deployment"}
                </p>
              </div>

              <div className="flex gap-3">
                <Link
                  href="/onboarding"
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 font-medium text-background"
                >
                  Try Again
                </Link>
                <Link
                  href="/dashboard"
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border/60 px-6 py-3 font-medium transition-colors hover:bg-secondary"
                >
                  Go to Dashboard
                </Link>
              </div>
            </div>
          )}
        </div>

        {!isCompleted && !isFailed && (
          <p className="mt-6 text-center text-xs text-muted-foreground">
            This may take up to 90 seconds. Please don't close this window.
          </p>
        )}
      </div>
    </div>
  )
}
