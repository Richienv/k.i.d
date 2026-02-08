import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const clientId = searchParams.get('client_id')
    const status = searchParams.get('status')

    const where: any = {}
    
    if (clientId) {
      where.lead = {
        clientId,
      }
    }
    
    if (status) {
      where.status = status
    }

    const meetings = await prisma.meeting.findMany({
      where,
      include: {
        lead: {
          select: {
            name: true,
            email: true,
            whatsapp: true,
          },
        },
      },
      orderBy: {
        scheduledAt: 'desc',
      },
    })

    return NextResponse.json({ data: meetings })
  } catch (error) {
    console.error('Error fetching meetings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch meetings' },
      { status: 500 }
    )
  }
}
