import { supabaseAdmin } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { openclawAPI } from '@/lib/openclaw-api'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('clientId')
    const workspaceId = searchParams.get('workspaceId')

    let query = supabaseAdmin
      .from('bot_health')
      .select(`
        *,
        clients (
          id,
          brand_name,
          openclaw_workspace_id
        )
      `)
      .order('last_health_check_at', { ascending: false })

    if (clientId) {
      query = query.eq('client_id', clientId)
    }

    if (workspaceId) {
      query = query.eq('workspace_id', workspaceId)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ data })
  } catch (error: any) {
    console.error('[Admin Bot Health] GET error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { workspaceId } = body

    if (!workspaceId) {
      return NextResponse.json(
        { error: 'Workspace ID required' },
        { status: 400 }
      )
    }

    // Get client by workspace ID
    const { data: client } = await supabaseAdmin
      .from('clients')
      .select('id')
      .eq('openclaw_workspace_id', workspaceId)
      .single()

    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // Check health from OpenClaw API
    const health = await openclawAPI.checkHealth(workspaceId)

    // Update or insert bot health record
    const { data: botHealth, error } = await supabaseAdmin
      .from('bot_health')
      .upsert({
        client_id: client.id,
        workspace_id: workspaceId,
        status: health.isRunning ? 'running' : 'stopped',
        uptime_seconds: health.uptime || 0,
        messages_processed: health.messagesProcessed || 0,
        last_health_check_at: new Date().toISOString(),
        last_activity_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ data: botHealth })
  } catch (error: any) {
    console.error('[Admin Bot Health] POST error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { workspaceId, action } = body

    if (!workspaceId || !action) {
      return NextResponse.json(
        { error: 'Workspace ID and action required' },
        { status: 400 }
      )
    }

    if (action === 'restart') {
      await openclawAPI.restartWorkspace(workspaceId)

      // Log the activity
      const { data: client } = await supabaseAdmin
        .from('clients')
        .select('id')
        .eq('openclaw_workspace_id', workspaceId)
        .single()

      if (client) {
        await supabaseAdmin.from('bot_activity_log').insert({
          client_id: client.id,
          workspace_id: workspaceId,
          event_type: 'restart',
          event_data: { triggered_by: 'admin' },
        })

        // Update bot health status
        await supabaseAdmin
          .from('bot_health')
          .update({
            status: 'running',
            last_health_check_at: new Date().toISOString(),
          })
          .eq('workspace_id', workspaceId)
      }

      return NextResponse.json({ success: true, message: 'Bot restarted' })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error: any) {
    console.error('[Admin Bot Health] PATCH error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
