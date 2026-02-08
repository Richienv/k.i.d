import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const clientId = searchParams.get('client_id')

    if (!clientId) {
      return NextResponse.json(
        { error: 'Missing client_id' },
        { status: 400 }
      )
    }

    const settings = await prisma.setting.findMany({
      where: { clientId },
    })

    const settingsMap = settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value
      return acc
    }, {} as Record<string, string>)

    return NextResponse.json({ data: settingsMap })
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { client_id, key, value } = body

    if (!client_id || !key || value === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: client_id, key, value' },
        { status: 400 }
      )
    }

    const setting = await prisma.setting.upsert({
      where: {
        clientId_key: {
          clientId: client_id,
          key,
        },
      },
      update: { value },
      create: {
        clientId: client_id,
        key,
        value,
      },
    })

    return NextResponse.json({ data: setting })
  } catch (error) {
    console.error('Error updating setting:', error)
    return NextResponse.json(
      { error: 'Failed to update setting' },
      { status: 500 }
    )
  }
}
