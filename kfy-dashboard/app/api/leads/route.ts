import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const clientId = searchParams.get('client_id')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    const where: any = {}
    
    if (clientId) {
      where.clientId = clientId
    }
    
    if (status) {
      where.status = status
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { whatsapp: { contains: search, mode: 'insensitive' } },
      ]
    }

    const leads = await prisma.lead.findMany({
      where,
      include: {
        client: {
          select: {
            brandName: true,
          },
        },
        meetings: {
          where: {
            status: 'booked',
          },
        },
      },
      orderBy: {
        lastActivityAt: 'desc',
      },
    })

    return NextResponse.json({ data: leads })
  } catch (error) {
    console.error('Error fetching leads:', error)
    return NextResponse.json(
      { error: 'Failed to fetch leads' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, whatsapp, phone, budget, company, clientId, source } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Try to find client by subdomain from referer or use provided clientId
    let resolvedClientId = clientId
    if (!resolvedClientId) {
      const referer = request.headers.get('referer') || ''
      const match = referer.match(/\/p\/([a-z0-9-]+)/)
      if (match) {
        const slug = match[1]
        // For published pages, we could store clientId in page metadata
        // For now, create lead without client association
      }
    }

    if (!resolvedClientId) {
      return NextResponse.json({ error: 'clientId is required' }, { status: 400 })
    }

    const lead = await prisma.lead.create({
      data: {
        name: name || email.split('@')[0],
        email,
        whatsapp: whatsapp || phone,
        status: 'NEW',
        source: source || 'landing_page',
        score: 0,
        lastActivityAt: new Date(),
        clientId: resolvedClientId,
      },
    })

    return NextResponse.json({ 
      success: true, 
      leadId: lead.id,
      message: 'Thank you! We will contact you soon.' 
    })
  } catch (error: any) {
    console.error('Error creating lead:', error)
    return NextResponse.json(
      { error: 'Failed to create lead', message: error.message },
      { status: 500 }
    )
  }
}
