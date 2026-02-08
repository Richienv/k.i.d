import crypto from 'crypto'

const OPENCLAW_API_URL = process.env.OPENCLAW_API_URL || 'https://api.openclaw.io'
const OPENCLAW_API_KEY = process.env.OPENCLAW_API_KEY || ''
const OPENCLAW_WEBHOOK_SECRET = process.env.OPENCLAW_WEBHOOK_SECRET || ''

// ─── Helpers ───────────────────────────────────────────────────────────────────

async function openclawFetch(path: string, options: RequestInit = {}) {
  const url = `${OPENCLAW_API_URL}${path}`

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENCLAW_API_KEY}`,
      ...options.headers,
    },
  })

  const body = await res.json().catch(() => null)

  if (!res.ok) {
    const errorMsg = body?.message || body?.error || res.statusText
    throw new OpenClawError(
      `OpenClaw API error [${res.status}]: ${errorMsg}`,
      res.status,
      body
    )
  }

  return body
}

export class OpenClawError extends Error {
  status: number
  body: any
  constructor(message: string, status: number, body: any) {
    super(message)
    this.name = 'OpenClawError'
    this.status = status
    this.body = body
  }
}

// ─── Webhook Signature Verification ────────────────────────────────────────────

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  if (!OPENCLAW_WEBHOOK_SECRET) {
    console.warn('[OpenClaw] No OPENCLAW_WEBHOOK_SECRET set — skipping verification')
    return true
  }

  if (!signatureHeader) {
    return false
  }

  const expectedSignature = crypto
    .createHmac('sha256', OPENCLAW_WEBHOOK_SECRET)
    .update(rawBody, 'utf8')
    .digest('hex')

  const providedSig = signatureHeader.replace('sha256=', '')

  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature, 'hex'),
    Buffer.from(providedSig, 'hex')
  )
}

// ─── Bot Deployment ────────────────────────────────────────────────────────────

export interface DeployBotParams {
  client_id: string
  brand_name: string
  tone: string
  whatsapp_number?: string
  business_email?: string
  booking_link?: string
  offer_description?: string
}

export interface DeployBotResponse {
  bot_id: string
  workspace_url: string
  webhook_secret: string
  status: string
  channels: {
    whatsapp: string
    email: string
  }
}

export async function deployBot(params: DeployBotParams): Promise<DeployBotResponse> {
  const res = await openclawFetch('/api/v1/bot/deploy', {
    method: 'POST',
    body: JSON.stringify(params),
  })
  return res.data
}

// ─── Send Message (Human Override or Bot Trigger) ──────────────────────────────

export interface SendMessageParams {
  lead_id: string
  content: string
  sender_type: 'human' | 'bot'
  channel: 'whatsapp' | 'email'
}

export interface SendMessageResponse {
  message_id: string
  sent_at: string
  delivered: boolean
}

export async function sendMessage(params: SendMessageParams): Promise<SendMessageResponse> {
  const res = await openclawFetch(`/api/v1/conversations/${params.lead_id}/message`, {
    method: 'POST',
    body: JSON.stringify({
      content: params.content,
      sender_type: params.sender_type,
      channel: params.channel,
    }),
  })
  return res.data
}

// ─── Trigger Bot Welcome (after lead capture) ──────────────────────────────────

export interface TriggerWelcomeParams {
  client_id: string
  lead: {
    name: string
    email?: string
    whatsapp?: string
    interest?: string
  }
}

export async function triggerBotWelcome(params: TriggerWelcomeParams): Promise<void> {
  await openclawFetch('/api/v1/bot/trigger', {
    method: 'POST',
    body: JSON.stringify({
      client_id: params.client_id,
      action: 'send_welcome',
      lead: params.lead,
    }),
  })
}

// ─── Update Bot Settings ───────────────────────────────────────────────────────

export interface UpdateBotSettingsParams {
  bot_id: string
  is_active?: boolean
  tone?: string
  qualification_questions?: string[]
  auto_reply_enabled?: boolean
  escalation_threshold?: number
  booking_link?: string
}

export async function updateBotSettings(params: UpdateBotSettingsParams): Promise<void> {
  const { bot_id, ...settings } = params
  await openclawFetch(`/api/v1/bot/${bot_id}/settings`, {
    method: 'PUT',
    body: JSON.stringify(settings),
  })
}

// ─── Get Bot Status ────────────────────────────────────────────────────────────

export interface BotStatus {
  bot_id: string
  is_active: boolean
  channels: {
    whatsapp: string
    email: string
  }
  last_activity: string
}

export async function getBotStatus(workspaceId: string): Promise<BotStatus> {
  const res = await openclawFetch(`/api/v1/bot/${workspaceId}/status`)
  return res.data
}

// ─── Check API Health ──────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{ status: string; latency_ms: number }> {
  const start = Date.now()
  try {
    await openclawFetch('/api/v1/health')
    return { status: 'connected', latency_ms: Date.now() - start }
  } catch (error) {
    return { status: 'disconnected', latency_ms: Date.now() - start }
  }
}

// ─── Convenience: check if OpenClaw is configured ──────────────────────────────

export function isConfigured(): boolean {
  return !!OPENCLAW_API_KEY && OPENCLAW_API_KEY !== 'your_openclaw_api_key'
}
