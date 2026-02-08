import { prisma } from "./prisma"

export interface DeploymentConfig {
  brandName: string
  businessEmail: string
  bookingLink?: string
  botTone?: string
  offerDescription?: string
  whatsappNumber?: string
  subdomain: string
  landingPageHeadline?: string
  landingPageDescription?: string
}

export interface DeploymentStep {
  id: string
  name: string
  description: string
  estimatedSeconds: number
}

export const DEPLOYMENT_STEPS: DeploymentStep[] = [
  {
    id: "create_workspace",
    name: "Create OpenClaw Workspace",
    description: "Provisioning dedicated workspace and API keys",
    estimatedSeconds: 15,
  },
  {
    id: "configure_bot",
    name: "Configure AI Bot",
    description: "Setting up bot personality, tone, and qualification rules",
    estimatedSeconds: 10,
  },
  {
    id: "setup_channels",
    name: "Setup Communication Channels",
    description: "Connecting WhatsApp and email integrations",
    estimatedSeconds: 20,
  },
  {
    id: "generate_landing_page",
    name: "Generate Landing Page",
    description: "Creating branded lead capture page",
    estimatedSeconds: 10,
  },
  {
    id: "deploy_landing_page",
    name: "Deploy Landing Page",
    description: "Publishing to production URL",
    estimatedSeconds: 15,
  },
  {
    id: "connect_webhooks",
    name: "Connect Webhooks",
    description: "Setting up real-time event notifications",
    estimatedSeconds: 10,
  },
  {
    id: "verify_system",
    name: "Verify System",
    description: "Running end-to-end health checks",
    estimatedSeconds: 10,
  },
]

export const TOTAL_ESTIMATED_TIME = DEPLOYMENT_STEPS.reduce(
  (acc, step) => acc + step.estimatedSeconds,
  0
)

type DeploymentStatus = "provisioning" | "in_progress" | "completed" | "failed"
type StepStatus = "pending" | "in_progress" | "completed" | "failed"

export class DeploymentEngine {
  private jobId: string
  private clientId: string

  constructor(jobId: string, clientId: string) {
    this.jobId = jobId
    this.clientId = clientId
  }

  private async updateJobStatus(
    status: DeploymentStatus,
    currentStep?: string,
    currentStepStatus?: StepStatus,
    completedSteps?: string[],
    errorMessage?: string
  ) {
    await prisma.deploymentJob.update({
      where: { id: this.jobId },
      data: {
        status,
        currentStep,
        currentStepStatus,
        completedSteps: completedSteps ? JSON.stringify(completedSteps) : undefined,
        errorMessage,
        updatedAt: new Date(),
        ...(status === "completed" || status === "failed"
          ? { completedAt: new Date() }
          : {}),
      },
    })
  }

  private async simulateStep(stepId: string, durationMs: number): Promise<boolean> {
    // In production, this would call actual APIs
    // For now, simulate with a delay
    await new Promise((resolve) => setTimeout(resolve, durationMs))
    return true
  }

  async createWorkspace(config: DeploymentConfig): Promise<string> {
    // Simulated: In production, call OpenClaw API to create workspace
    const workspaceId = `ws_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    
    await prisma.client.update({
      where: { id: this.clientId },
      data: { openclawWorkspaceId: workspaceId },
    })
    
    return workspaceId
  }

  async configureBot(config: DeploymentConfig): Promise<void> {
    // Update client bot settings
    await prisma.client.update({
      where: { id: this.clientId },
      data: {
        botTone: config.botTone || "friendly",
        offerDescription: config.offerDescription,
      },
    })

    // Store bot configuration settings
    const botSettings = [
      { key: "bot_mode", value: "autonomous" },
      { key: "qualification_threshold", value: "70" },
      { key: "auto_escalate", value: "true" },
    ]

    for (const setting of botSettings) {
      await prisma.setting.upsert({
        where: { clientId_key: { clientId: this.clientId, key: setting.key } },
        update: { value: setting.value },
        create: { clientId: this.clientId, key: setting.key, value: setting.value },
      })
    }
  }

  async setupChannels(config: DeploymentConfig): Promise<void> {
    // Create integration records for WhatsApp and Email
    const channels = [
      { provider: "whatsapp", status: config.whatsappNumber ? "connected" : "pending" },
      { provider: "gmail", status: config.businessEmail ? "connected" : "pending" },
    ]

    for (const channel of channels) {
      await prisma.integration.upsert({
        where: { clientId_provider: { clientId: this.clientId, provider: channel.provider } },
        update: { status: channel.status },
        create: {
          clientId: this.clientId,
          provider: channel.provider,
          status: channel.status,
        },
      })
    }

    // Update client contact info
    await prisma.client.update({
      where: { id: this.clientId },
      data: {
        whatsappNumber: config.whatsappNumber,
        businessEmail: config.businessEmail,
      },
    })
  }

  async generateLandingPage(config: DeploymentConfig): Promise<void> {
    // Store landing page configuration
    const lpSettings = [
      { key: `lp_${config.subdomain}_headline`, value: config.landingPageHeadline || `${config.brandName} - Start Your Journey` },
      { key: `lp_${config.subdomain}_description`, value: config.landingPageDescription || "Connect with us to learn more" },
      { key: `lp_${config.subdomain}_status`, value: "live" },
      { key: "landing_page_subdomain", value: config.subdomain },
    ]

    for (const setting of lpSettings) {
      await prisma.setting.upsert({
        where: { clientId_key: { clientId: this.clientId, key: setting.key } },
        update: { value: setting.value },
        create: { clientId: this.clientId, key: setting.key, value: setting.value },
      })
    }

    // Update client subdomain
    await prisma.client.update({
      where: { id: this.clientId },
      data: { subdomain: config.subdomain },
    })
  }

  async deployLandingPage(config: DeploymentConfig): Promise<string> {
    // In production, this would deploy via Vercel API
    // For now, return the local URL
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    return `${appUrl}/lp/${config.subdomain}`
  }

  async connectWebhooks(): Promise<void> {
    // Store webhook configuration
    const webhookSettings = [
      { key: "webhook_lead_created", value: "active" },
      { key: "webhook_meeting_booked", value: "active" },
      { key: "webhook_lead_qualified", value: "active" },
    ]

    for (const setting of webhookSettings) {
      await prisma.setting.upsert({
        where: { clientId_key: { clientId: this.clientId, key: setting.key } },
        update: { value: setting.value },
        create: { clientId: this.clientId, key: setting.key, value: setting.value },
      })
    }
  }

  async verifySystem(): Promise<boolean> {
    // Run health checks
    const client = await prisma.client.findUnique({
      where: { id: this.clientId },
      include: {
        settings: true,
        integrations: true,
      },
    })

    if (!client) return false
    if (!client.openclawWorkspaceId) return false
    if (!client.subdomain) return false

    return true
  }

  async run(config: DeploymentConfig): Promise<void> {
    const completedSteps: string[] = []

    try {
      await this.updateJobStatus("in_progress", "create_workspace", "in_progress", completedSteps)
      
      // Step 1: Create Workspace
      await this.createWorkspace(config)
      await this.simulateStep("create_workspace", 2000)
      completedSteps.push("create_workspace")
      await this.updateJobStatus("in_progress", "configure_bot", "in_progress", completedSteps)

      // Step 2: Configure Bot
      await this.configureBot(config)
      await this.simulateStep("configure_bot", 1500)
      completedSteps.push("configure_bot")
      await this.updateJobStatus("in_progress", "setup_channels", "in_progress", completedSteps)

      // Step 3: Setup Channels
      await this.setupChannels(config)
      await this.simulateStep("setup_channels", 2500)
      completedSteps.push("setup_channels")
      await this.updateJobStatus("in_progress", "generate_landing_page", "in_progress", completedSteps)

      // Step 4: Generate Landing Page
      await this.generateLandingPage(config)
      await this.simulateStep("generate_landing_page", 1500)
      completedSteps.push("generate_landing_page")
      await this.updateJobStatus("in_progress", "deploy_landing_page", "in_progress", completedSteps)

      // Step 5: Deploy Landing Page
      const landingPageUrl = await this.deployLandingPage(config)
      await this.simulateStep("deploy_landing_page", 2000)
      completedSteps.push("deploy_landing_page")
      await this.updateJobStatus("in_progress", "connect_webhooks", "in_progress", completedSteps)

      // Step 6: Connect Webhooks
      await this.connectWebhooks()
      await this.simulateStep("connect_webhooks", 1500)
      completedSteps.push("connect_webhooks")
      await this.updateJobStatus("in_progress", "verify_system", "in_progress", completedSteps)

      // Step 7: Verify System
      const verified = await this.verifySystem()
      await this.simulateStep("verify_system", 1500)
      
      if (!verified) {
        throw new Error("System verification failed")
      }
      
      completedSteps.push("verify_system")

      // Update job with final status and URLs
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      await prisma.deploymentJob.update({
        where: { id: this.jobId },
        data: {
          status: "completed",
          currentStep: null,
          currentStepStatus: null,
          completedSteps: JSON.stringify(completedSteps),
          dashboardUrl: `${appUrl}/dashboard`,
          landingPageUrl: `${appUrl}/lp/${config.subdomain}`,
          completedAt: new Date(),
          updatedAt: new Date(),
        },
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error"
      await this.updateJobStatus("failed", undefined, undefined, completedSteps, errorMessage)
      throw error
    }
  }
}

export async function startDeployment(
  clientId: string,
  config: DeploymentConfig
): Promise<string> {
  // Create deployment job
  const job = await prisma.deploymentJob.create({
    data: {
      clientId,
      status: "provisioning",
      estimatedTime: TOTAL_ESTIMATED_TIME,
    },
  })

  // Run deployment in background (non-blocking)
  const engine = new DeploymentEngine(job.id, clientId)
  engine.run(config).catch((error) => {
    console.error("Deployment failed:", error)
  })

  return job.id
}

export async function getDeploymentStatus(jobId: string) {
  const job = await prisma.deploymentJob.findUnique({
    where: { id: jobId },
  })

  if (!job) return null

  const completedSteps = JSON.parse(job.completedSteps) as string[]
  const currentStepIndex = DEPLOYMENT_STEPS.findIndex(
    (s) => s.id === job.currentStep
  )

  // Calculate progress percentage
  const progressPercent = Math.round(
    (completedSteps.length / DEPLOYMENT_STEPS.length) * 100
  )

  // Calculate elapsed and remaining time
  const elapsedSeconds = Math.round(
    (Date.now() - job.createdAt.getTime()) / 1000
  )
  const remainingSeconds = Math.max(0, job.estimatedTime - elapsedSeconds)

  return {
    id: job.id,
    status: job.status,
    currentStep: job.currentStep,
    currentStepStatus: job.currentStepStatus,
    completedSteps,
    errorMessage: job.errorMessage,
    dashboardUrl: job.dashboardUrl,
    landingPageUrl: job.landingPageUrl,
    progressPercent,
    elapsedSeconds,
    remainingSeconds,
    steps: DEPLOYMENT_STEPS.map((step, index) => ({
      ...step,
      status: completedSteps.includes(step.id)
        ? "completed"
        : step.id === job.currentStep
        ? job.currentStepStatus
        : "pending",
    })),
    createdAt: job.createdAt,
    completedAt: job.completedAt,
  }
}
