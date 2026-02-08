import { supabase, supabaseAdmin } from './supabase'
import { prisma } from './prisma'

export interface SyncResult {
  success: boolean
  clientId?: string
  error?: string
}

/**
 * Sync a client from local SQLite to Supabase
 * Called whenever a client is created or updated
 */
export async function syncClientToSupabase(localClientId: string): Promise<SyncResult> {
  try {
    // Get client data from local database
    const client = await prisma.client.findUnique({
      where: { id: localClientId },
      include: {
        integrations: true,
        settings: true,
        deploymentJobs: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    })

    if (!client) {
      return { success: false, error: 'Client not found in local database' }
    }

    // Check if client already exists in Supabase
    const { data: existingClient } = await supabase
      .from('clients')
      .select('id')
      .eq('id', client.id)
      .single()

    const clientData = {
      id: client.id,
      brand_name: client.brandName,
      email: client.businessEmail || '',
      whatsapp_number: client.whatsappNumber,
      subdomain: client.subdomain,
      openclaw_workspace_id: client.openclawWorkspaceId,
      status: 'active' as const,
      updated_at: new Date().toISOString(),
    }

    if (existingClient) {
      // Update existing client
      const { error } = await supabase
        .from('clients')
        .update(clientData)
        .eq('id', client.id)

      if (error) throw error
    } else {
      // Insert new client
      const { error } = await supabase
        .from('clients')
        .insert({
          ...clientData,
          created_at: new Date().toISOString(),
        })

      if (error) throw error
    }

    return { success: true, clientId: client.id }
  } catch (error) {
    console.error('Error syncing client to Supabase:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

/**
 * Create a subscription for a client
 */
export async function createSubscription(
  clientId: string,
  plan: 'starter' | 'growth' | 'enterprise',
  billingCycle: 'monthly' | 'yearly' = 'yearly'
): Promise<SyncResult> {
  try {
    const prices = {
      starter: { monthly: 29, yearly: 290 },
      growth: { monthly: 79, yearly: 790 },
      enterprise: { monthly: 199, yearly: 1990 },
    }

    const startDate = new Date()
    const endDate = new Date(startDate)
    
    if (billingCycle === 'yearly') {
      endDate.setFullYear(endDate.getFullYear() + 1)
    } else {
      endDate.setMonth(endDate.getMonth() + 1)
    }

    const subscriptionData = {
      client_id: clientId,
      plan,
      billing_cycle: billingCycle,
      status: 'active' as const,
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      price: prices[plan][billingCycle],
      currency: 'USD',
      next_billing_date: endDate.toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { error } = await supabase
      .from('subscriptions')
      .insert(subscriptionData)

    if (error) throw error

    return { success: true, clientId }
  } catch (error) {
    console.error('Error creating subscription:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

/**
 * Update bot health status in Supabase
 */
export async function updateBotHealth(
  clientId: string,
  workspaceId: string,
  health: {
    status: 'healthy' | 'degraded' | 'offline' | 'error'
    uptimePercent?: number
    messagesProcessed24h?: number
    lastResponseTimeMs?: number | null
    errors24h?: number
  }
): Promise<SyncResult> {
  try {
    const healthData = {
      client_id: clientId,
      workspace_id: workspaceId,
      status: health.status,
      uptime_percent: health.uptimePercent ?? 99.9,
      messages_processed_24h: health.messagesProcessed24h ?? 0,
      last_response_time_ms: health.lastResponseTimeMs ?? null,
      errors_24h: health.errors24h ?? 0,
      last_check_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    // Check if health record exists
    const { data: existing } = await supabase
      .from('bot_health')
      .select('id')
      .eq('client_id', clientId)
      .eq('workspace_id', workspaceId)
      .single()

    if (existing) {
      const { error } = await supabase
        .from('bot_health')
        .update(healthData)
        .eq('id', existing.id)

      if (error) throw error
    } else {
      const { error } = await supabase
        .from('bot_health')
        .insert({
          ...healthData,
          created_at: new Date().toISOString(),
        })

      if (error) throw error
    }

    return { success: true, clientId }
  } catch (error) {
    console.error('Error updating bot health:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

/**
 * Log bot activity event
 */
export async function logBotActivity(
  clientId: string,
  eventType: 'message_received' | 'message_sent' | 'lead_qualified' | 'meeting_booked' | 'error' | 'channel_connected' | 'channel_disconnected',
  description: string,
  metadata?: Record<string, any>
): Promise<SyncResult> {
  try {
    const { error } = await supabase
      .from('bot_activity_logs')
      .insert({
        client_id: clientId,
        event_type: eventType,
        description,
        metadata: metadata || null,
        created_at: new Date().toISOString(),
      })

    if (error) throw error

    return { success: true, clientId }
  } catch (error) {
    console.error('Error logging bot activity:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

/**
 * Get all clients with their subscription info
 */
export async function getAllClientsWithSubscriptions() {
  try {
    const { data, error } = await supabase
      .from('client_subscriptions')
      .select('*')
      .order('brand_name')

    if (error) throw error

    return { success: true, data }
  } catch (error) {
    console.error('Error fetching clients:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      data: null
    }
  }
}

/**
 * Get bot health summary for all clients
 */
export async function getAllBotHealth() {
  try {
    const { data, error } = await supabase
      .from('bot_health_summary')
      .select('*')
      .order('last_check_at', { ascending: false })

    if (error) throw error

    return { success: true, data }
  } catch (error) {
    console.error('Error fetching bot health:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      data: null
    }
  }
}

/**
 * Get recent bot activity for a client
 */
export async function getClientBotActivity(clientId: string, limit: number = 50) {
  try {
    const { data, error } = await supabase
      .from('bot_activity_logs')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error

    return { success: true, data }
  } catch (error) {
    console.error('Error fetching bot activity:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      data: null
    }
  }
}

/**
 * Get subscription details for a client
 */
export async function getClientSubscription(clientId: string) {
  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('client_id', clientId)
      .eq('status', 'active')
      .single()

    if (error && error.code !== 'PGRST116') throw error // PGRST116 = no rows returned

    return { success: true, data }
  } catch (error) {
    console.error('Error fetching subscription:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      data: null
    }
  }
}
