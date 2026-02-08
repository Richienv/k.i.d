import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// GET /api/subscriptions - Get all subscriptions or for a specific client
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
          brand_name,
          email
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

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('[Subscriptions] GET error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// POST /api/subscriptions - Create a new subscription
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      clientId,
      plan,
      billingCycle = 'yearly',
      startDate,
      paymentMethod,
      stripeCustomerId,
      stripeSubscriptionId,
    } = body

    if (!clientId || !plan) {
      return NextResponse.json(
        { success: false, error: 'Client ID and plan are required' },
        { status: 400 }
      )
    }

    // Pricing tiers
    const prices = {
      starter: { monthly: 29, yearly: 290 },
      growth: { monthly: 79, yearly: 790 },
      enterprise: { monthly: 199, yearly: 1990 },
    }

    const start = startDate ? new Date(startDate) : new Date()
    const end = new Date(start)
    
    if (billingCycle === 'yearly') {
      end.setFullYear(end.getFullYear() + 1)
    } else {
      end.setMonth(end.getMonth() + 1)
    }

    const subscriptionData = {
      client_id: clientId,
      plan,
      billing_cycle: billingCycle,
      status: 'active',
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      price: prices[plan as keyof typeof prices][billingCycle as keyof typeof prices['starter']],
      currency: 'USD',
      next_billing_date: end.toISOString(),
      payment_method: paymentMethod,
      stripe_customer_id: stripeCustomerId,
      stripe_subscription_id: stripeSubscriptionId,
    }

    const { data, error } = await supabaseAdmin
      .from('subscriptions')
      .insert(subscriptionData)
      .select()
      .single()

    if (error) throw error

    // Log the subscription creation
    await supabaseAdmin.from('bot_activity_logs').insert({
      client_id: clientId,
      event_type: 'channel_connected',
      description: `Subscription created: ${plan} (${billingCycle})`,
      metadata: {
        plan,
        billingCycle,
        price: subscriptionData.price,
      },
    })

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('[Subscriptions] POST error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// PATCH /api/subscriptions - Update a subscription
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { subscriptionId, status, cancelAtEnd } = body

    if (!subscriptionId) {
      return NextResponse.json(
        { success: false, error: 'Subscription ID is required' },
        { status: 400 }
      )
    }

    const updateData: any = {}
    if (status) updateData.status = status
    if (cancelAtEnd) {
      updateData.status = 'cancelled'
      updateData.end_date = new Date().toISOString()
    }
    updateData.updated_at = new Date().toISOString()

    const { data, error } = await supabaseAdmin
      .from('subscriptions')
      .update(updateData)
      .eq('id', subscriptionId)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('[Subscriptions] PATCH error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
