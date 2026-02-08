import { NextRequest, NextResponse } from 'next/server'
import { syncClientToSupabase, createSubscription } from '@/lib/supabase-sync'
import { prisma } from '@/lib/prisma'

// POST /api/deploy/sync-to-supabase - Sync a deployed client to Supabase
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { clientId, plan = 'growth', billingCycle = 'yearly' } = body

    if (!clientId) {
      return NextResponse.json(
        { success: false, error: 'Client ID is required' },
        { status: 400 }
      )
    }

    // 1. Sync client to Supabase
    const syncResult = await syncClientToSupabase(clientId)
    if (!syncResult.success) {
      return NextResponse.json(syncResult, { status: 500 })
    }

    // 2. Create subscription in Supabase
    const subscriptionResult = await createSubscription(clientId, plan, billingCycle)
    if (!subscriptionResult.success) {
      return NextResponse.json(subscriptionResult, { status: 500 })
    }

    // 3. Update local client to mark as synced
    await prisma.client.update({
      where: { id: clientId },
      data: {
        // Add any local tracking fields if needed
      },
    })

    return NextResponse.json({
      success: true,
      clientId,
      message: 'Client synced to Supabase with subscription',
    })
  } catch (error: any) {
    console.error('[Deploy Sync] Error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
