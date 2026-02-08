import { supabaseAdmin } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('clientId')
    const status = searchParams.get('status')

    let query = supabaseAdmin
      .from('subscriptions')
      .select(`
        *,
        clients (
          id,
          brand_name,
          business_email
        )
      `)
      .order('created_at', { ascending: false })

    if (clientId) {
      query = query.eq('client_id', clientId)
    }

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ data })
  } catch (error: any) {
    console.error('[Admin Subscriptions] GET error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      clientId,
      planName,
      amountUsd,
      billingCycle,
      startDate,
      endDate,
      autoRenew,
    } = body

    if (!clientId || !planName || !amountUsd || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const { data: subscription, error } = await supabaseAdmin
      .from('subscriptions')
      .insert({
        client_id: clientId,
        plan_name: planName,
        amount_usd: amountUsd,
        billing_cycle: billingCycle || 'yearly',
        start_date: startDate,
        end_date: endDate,
        auto_renew: autoRenew !== false,
        status: 'active',
        next_billing_date: endDate,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ data: subscription })
  } catch (error: any) {
    console.error('[Admin Subscriptions] POST error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { subscriptionId, status, endDate, autoRenew } = body

    if (!subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription ID required' },
        { status: 400 }
      )
    }

    const updates: any = {}
    if (status) updates.status = status
    if (endDate) updates.end_date = endDate
    if (autoRenew !== undefined) updates.auto_renew = autoRenew

    const { data, error } = await supabaseAdmin
      .from('subscriptions')
      .update(updates)
      .eq('id', subscriptionId)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ data })
  } catch (error: any) {
    console.error('[Admin Subscriptions] PATCH error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
