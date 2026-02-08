import { supabaseAdmin } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    let query = supabaseAdmin
      .from('clients')
      .select(`
        *,
        subscriptions (
          id,
          status,
          plan_name,
          end_date,
          next_billing_date
        ),
        bot_health (
          id,
          status,
          uptime_seconds,
          messages_processed,
          leads_generated,
          last_health_check_at
        )
      `)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('subscriptions.status', status)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ data })
  } catch (error: any) {
    console.error('[Admin Clients] GET error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { brandName, businessEmail, subdomain, whatsappNumber, offerDescription, botTone } = body

    if (!brandName || !businessEmail) {
      return NextResponse.json(
        { error: 'Brand name and email are required' },
        { status: 400 }
      )
    }

    const { data: client, error: clientError } = await supabaseAdmin
      .from('clients')
      .insert({
        brand_name: brandName,
        business_email: businessEmail,
        subdomain,
        whatsapp_number: whatsappNumber,
        offer_description: offerDescription,
        bot_tone: botTone || 'friendly',
      })
      .select()
      .single()

    if (clientError) throw clientError

    return NextResponse.json({ data: client })
  } catch (error: any) {
    console.error('[Admin Clients] POST error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
