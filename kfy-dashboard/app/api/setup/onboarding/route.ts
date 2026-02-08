import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const {
      brand_name,
      business_email,
      whatsapp_number,
      booking_link,
      offer_description,
      tone = 'friendly',
    } = body

    if (!brand_name || !business_email) {
      return NextResponse.json(
        { error: 'Missing required fields: brand_name, business_email' },
        { status: 400 }
      )
    }

    const client = await prisma.client.create({
      data: {
        brandName: brand_name,
        businessEmail: business_email,
        bookingLink: booking_link,
        botTone: tone,
        offerDescription: offer_description,
        openclawWorkspaceId: `openclaw_${Date.now()}`,
      },
    })

    await prisma.integration.createMany({
      data: [
        {
          clientId: client.id,
          provider: 'openclaw',
          status: 'pending',
        },
        {
          clientId: client.id,
          provider: 'whatsapp',
          status: whatsapp_number ? 'pending' : 'not_configured',
        },
        {
          clientId: client.id,
          provider: 'gmail',
          status: business_email ? 'pending' : 'not_configured',
        },
      ],
    })

    await prisma.setting.createMany({
      data: [
        { clientId: client.id, key: 'bot_mode', value: 'autopilot' },
        { clientId: client.id, key: 'qualification_threshold', value: '70' },
        { 
          clientId: client.id, 
          key: 'landing_page_subdomain', 
          value: brand_name.toLowerCase().replace(/\s+/g, '-') 
        },
        {
          clientId: client.id,
          key: 'landing_page_headline',
          value: `Welcome to ${brand_name}`,
        },
      ],
    })

    return NextResponse.json({
      success: true,
      data: {
        client_id: client.id,
        workspace_id: client.openclawWorkspaceId,
        dashboard_url: `/dashboard/${client.id}`,
        landing_page_url: `https://${brand_name.toLowerCase().replace(/\s+/g, '-')}.kidforyou.id`,
        next_steps: [
          'Configure OpenClaw workspace',
          'Connect WhatsApp Business API',
          'Set up Gmail OAuth',
          'Customize landing page',
          'Test bot conversation flow',
        ],
      },
    })
  } catch (error) {
    console.error('Onboarding error:', error)
    return NextResponse.json(
      { error: 'Failed to complete onboarding' },
      { status: 500 }
    )
  }
}
