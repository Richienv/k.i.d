import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { updateBotSettings, isConfigured } from '@/lib/openclaw'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        settings: true,
        integrations: true,
      },
    })

    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    return NextResponse.json({ data: client })
  } catch (error) {
    console.error('Error fetching client:', error)
    return NextResponse.json({ error: 'Failed to fetch client' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const allowedFields = [
      'brandName',
      'businessEmail',
      'bookingLink',
      'botTone',
      'offerDescription',
    ]

    const updateData: Record<string, any> = {}
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      )
    }

    const client = await prisma.client.update({
      where: { id },
      data: updateData,
    })

    // ── Sync tone / booking link to OpenClaw if configured ──────────────
    if (isConfigured() && client.openclawWorkspaceId) {
      const syncFields: Record<string, any> = {}
      if (updateData.botTone) syncFields.tone = updateData.botTone
      if (updateData.bookingLink) syncFields.booking_link = updateData.bookingLink

      if (Object.keys(syncFields).length > 0) {
        try {
          await updateBotSettings({
            bot_id: client.openclawWorkspaceId,
            ...syncFields,
          })
        } catch (err) {
          console.error('[ClientPatch] Failed to sync to OpenClaw:', err)
          // Non-blocking — local update still succeeded
        }
      }
    }

    return NextResponse.json({ data: client })
  } catch (error) {
    console.error('Error updating client:', error)
    return NextResponse.json({ error: 'Failed to update client' }, { status: 500 })
  }
}
