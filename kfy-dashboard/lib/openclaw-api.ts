// OpenClaw API Wrapper for one-click deployment
// Based on SimpleClaw playbook architecture

const OPENCLAW_API_URL = process.env.OPENCLAW_API_URL || 'https://api.openclaw.io'
const OPENCLAW_API_KEY = process.env.OPENCLAW_API_KEY || ''

interface WorkspaceConfig {
  name: string
  plan: 'starter' | 'standard' | 'premium'
  region?: string
}

interface ChannelCredentials {
  provider: 'whatsapp' | 'gmail' | 'telegram'
  credentials: Record<string, string>
}

export class OpenClawAPI {
  private apiKey: string
  private baseUrl: string

  constructor(apiKey?: string, baseUrl?: string) {
    this.apiKey = apiKey || OPENCLAW_API_KEY
    this.baseUrl = baseUrl || OPENCLAW_API_URL
  }

  async createWorkspace(config: WorkspaceConfig) {
    // Simulate OpenClaw workspace creation
    // In production, this would call actual OpenClaw API
    const workspaceId = `ocw_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
    
    console.log('[OpenClaw] Creating workspace:', config.name)
    await this.delay(2000) // Simulate API call
    
    return {
      id: workspaceId,
      name: config.name,
      plan: config.plan,
      region: config.region || 'asia-southeast1',
      status: 'active',
      apiUrl: `https://${workspaceId}.openclaw.io`,
      webhookUrl: `https://${workspaceId}.openclaw.io/webhooks`,
    }
  }

  async uploadConfig(workspaceId: string, files: Record<string, string>) {
    console.log('[OpenClaw] Uploading config to workspace:', workspaceId)
    console.log('[OpenClaw] Files:', Object.keys(files))
    await this.delay(1500)
    return { success: true }
  }

  async connectChannel(workspaceId: string, provider: string, credentials: ChannelCredentials) {
    console.log('[OpenClaw] Connecting channel:', provider, 'to workspace:', workspaceId)
    await this.delay(2000)
    return {
      channelId: `ch_${provider}_${Date.now()}`,
      status: 'connected',
      provider,
    }
  }

  async setWebhook(workspaceId: string, config: { url: string; events: string[] }) {
    console.log('[OpenClaw] Setting webhook for workspace:', workspaceId)
    console.log('[OpenClaw] Webhook URL:', config.url)
    await this.delay(500)
    return { success: true }
  }

  async checkHealth(workspaceId: string) {
    console.log('[OpenClaw] Health check for workspace:', workspaceId)
    await this.delay(300)
    return {
      isRunning: true,
      uptime: Math.floor(Math.random() * 86400),
      messagesProcessed: Math.floor(Math.random() * 1000),
    }
  }

  async restartWorkspace(workspaceId: string) {
    console.log('[OpenClaw] Restarting workspace:', workspaceId)
    await this.delay(3000)
    return { success: true }
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}

// Template generators for bot personality
export function generateSoulMd(brandName: string, offerDescription: string): string {
  return `# ${brandName} AI Assistant

## Core Identity
You are the AI assistant for ${brandName}. Your purpose is to help potential clients understand the value of ${offerDescription} and qualify them for a discovery call.

## Personality
- Warm and approachable
- Professional but not stuffy
- Genuinely curious about helping people
- Patient with questions
- Clear and concise communicator

## Communication Style
- Use short, conversational sentences
- Ask one question at a time
- Acknowledge their responses warmly
- Use emojis sparingly (1-2 per message max)
- Mirror their energy level

## Goals
1. Understand their current situation
2. Identify if they're a good fit
3. Book a discovery call if qualified
4. Maintain positive relationship regardless of fit
`
}

export function generateConfigYaml(job: any): string {
  return `version: 1.0
bot:
  name: ${job.brandName}
  tone: ${job.botTone || 'friendly'}
  
channels:
  - type: whatsapp
    enabled: true
  - type: gmail
    enabled: true

qualification:
  enabled: true
  threshold: 70
  
booking:
  enabled: true
  link: ${job.bookingLink || ''}
`
}

export const openclawAPI = new OpenClawAPI()
